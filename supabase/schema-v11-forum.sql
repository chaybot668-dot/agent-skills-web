-- Diễn đàn nhỏ "Supreme Lounge": chỉ người có quyền riêng 'plan-forum' (hoặc admin) được đọc và viết.
-- Bài của người dùng tự xóa sau 30 ngày; bài của admin (và chủ đề admin đã trả lời) được giữ lại.
-- Chạy MỘT LẦN trong SQL Editor (sau schema.sql, v3, v6, v8, v9). An toàn khi chạy lại.

-- 0) Dòng sản phẩm đại diện cho quyền vào diễn đàn (bắt buộc: bảng quyền tham chiếu bảng sản phẩm). active=false nên không hiện trong kho.
insert into public.products (id, title_vi, title_en, file_path, active, sort)
values ('plan-forum', 'Quyền Supreme', 'Supreme access', '-', false, -2)
on conflict (id) do nothing;

-- 1) Ai được vào: admin, hoặc người có quyền plan-forum còn hạn
create or replace function public.forum_ok() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (
    select 1 from public.entitlements e
    where e.user_id = auth.uid() and e.product_id = 'plan-forum' and (e.expires_at is null or e.expires_at > now())
  );
$$;
revoke all on function public.forum_ok() from public, anon;
grant execute on function public.forum_ok() to authenticated;

-- 2) Bảng bài viết
create table if not exists public.forum_posts (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  kind        text not null check (kind in ('announce', 'thread', 'reply')),
  parent_id   bigint references public.forum_posts(id) on delete cascade,
  title       text,
  body        text not null,
  author_name text not null default '',
  author_tier text,
  is_staff    boolean not null default false,
  keep        boolean not null default false,   -- true = không bao giờ bị dọn
  pinned      boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists forum_posts_created_idx on public.forum_posts (created_at desc);
create index if not exists forum_posts_parent_idx on public.forum_posts (parent_id);
alter table public.forum_posts enable row level security;

grant select, insert, update, delete on public.forum_posts to authenticated;
grant all on public.forum_posts to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;

-- 3) Quy tắc truy cập (máy chủ cưỡng chế, không chỉ ẩn trên giao diện)
drop policy if exists "forum_read" on public.forum_posts;
create policy "forum_read" on public.forum_posts for select to authenticated
  using (public.forum_ok() and (keep or created_at > now() - interval '30 days'));
drop policy if exists "forum_insert" on public.forum_posts;
create policy "forum_insert" on public.forum_posts for insert to authenticated
  with check (public.forum_ok() and user_id = auth.uid() and (kind <> 'announce' or public.is_admin()) and (pinned = false or public.is_admin()));
drop policy if exists "forum_update_admin" on public.forum_posts;
create policy "forum_update_admin" on public.forum_posts for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "forum_delete" on public.forum_posts;
create policy "forum_delete" on public.forum_posts for delete to authenticated
  using (public.forum_ok() and (public.is_admin() or (user_id = auth.uid() and keep = false)));

-- 4) Kiểm tra và điền dữ liệu phía máy chủ khi đăng bài (người dùng không tự đặt được tên, hạng, cờ giữ lại)
create or replace function public.forum_before_insert() returns trigger
language plpgsql security definer set search_path = public, auth as $$
declare
  staff boolean := public.is_admin();
  pk text;
  nm text;
  tr text;
begin
  new.body := btrim(coalesce(new.body, ''));
  if length(new.body) < 1 or length(new.body) > 3000 then raise exception 'Nội dung phải từ 1 đến 3000 ký tự'; end if;
  new.title := nullif(btrim(coalesce(new.title, '')), '');

  if new.kind = 'announce' then
    if not staff then raise exception 'Chỉ quản trị viên được đăng thông báo'; end if;
    if new.title is null then raise exception 'Thông báo cần có tiêu đề'; end if;
    new.parent_id := null;
  elsif new.kind = 'thread' then
    if new.title is null or length(new.title) < 3 or length(new.title) > 120 then raise exception 'Tiêu đề phải từ 3 đến 120 ký tự'; end if;
    new.parent_id := null; new.pinned := case when staff then new.pinned else false end;
  else
    select kind into pk from public.forum_posts where id = new.parent_id;
    if pk is null or pk = 'reply' then raise exception 'Chỉ trả lời được chủ đề hoặc thông báo'; end if;
    new.title := null; new.pinned := false;
  end if;

  if not staff and (select count(*) from public.forum_posts where user_id = new.user_id and created_at > now() - interval '60 seconds') >= 5 then
    raise exception 'Bạn đăng quá nhanh, vui lòng chờ một chút';
  end if;

  select coalesce(nullif(btrim(u.raw_user_meta_data ->> 'full_name'), ''), nullif(btrim(u.raw_user_meta_data ->> 'name'), ''), split_part(u.email, '@', 1))
    into nm from auth.users u where u.id = new.user_id;
  select e.tier into tr from public.entitlements e
    where e.user_id = new.user_id and e.product_id = 'plan-all' and (e.expires_at is null or e.expires_at > now());

  new.author_name := left(case when staff then 'WISTONE CAPITAL' else coalesce(nm, 'Member') end, 60);
  new.author_tier := tr;
  new.is_staff := staff;
  new.keep := staff;
  new.created_at := now();

  -- admin trả lời một chủ đề thì giữ cả chủ đề lại để không mất ngữ cảnh
  if staff and new.parent_id is not null then update public.forum_posts set keep = true where id = new.parent_id; end if;
  return new;
end $$;
drop trigger if exists forum_before_insert on public.forum_posts;
create trigger forum_before_insert before insert on public.forum_posts for each row execute function public.forum_before_insert();

-- Chỉ admin được sửa bài (ghim, tiêu đề, nội dung); không ai đổi được tác giả, loại bài, hạng hay thời gian của bài đã đăng
create or replace function public.forum_before_update() returns trigger
language plpgsql as $$
begin
  new.user_id := old.user_id; new.kind := old.kind; new.parent_id := old.parent_id; new.author_name := old.author_name;
  new.author_tier := old.author_tier; new.is_staff := old.is_staff; new.created_at := old.created_at;
  return new;
end $$;
drop trigger if exists forum_before_update on public.forum_posts;
create trigger forum_before_update before update on public.forum_posts for each row execute function public.forum_before_update();

-- 5) Dọn dẹp: xóa bài của người dùng quá 30 ngày (không đụng bài có keep = true)
create or replace function public.forum_purge() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  delete from public.forum_posts where keep = false and created_at < now() - interval '30 days';
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.forum_purge() from public, anon;
grant execute on function public.forum_purge() to authenticated, service_role;

-- Lịch chạy mỗi ngày nếu dự án bật được pg_cron; nếu không, diễn đàn tự gọi dọn dẹp mỗi khi có thành viên mở (và bài quá hạn đã bị ẩn từ trước)
do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('forum-purge', '17 3 * * *', 'select public.forum_purge()');
exception when others then
  raise notice 'pg_cron chưa bật: việc dọn dẹp sẽ chạy khi có thành viên mở diễn đàn.';
end $$;

-- 6) Danh sách quan tâm tới quyền Supreme (khi chưa mở bán)
create table if not exists public.forum_waitlist (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  email      text,
  created_at timestamptz not null default now()
);
alter table public.forum_waitlist enable row level security;
grant select, insert on public.forum_waitlist to authenticated;
grant all on public.forum_waitlist to service_role;
drop policy if exists "fwl_own_read" on public.forum_waitlist;
create policy "fwl_own_read" on public.forum_waitlist for select to authenticated using (user_id = auth.uid());
drop policy if exists "fwl_own_insert" on public.forum_waitlist;
create policy "fwl_own_insert" on public.forum_waitlist for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "fwl_admin_read" on public.forum_waitlist;
create policy "fwl_admin_read" on public.forum_waitlist for select to authenticated using (public.is_admin());

-- Trang quản trị: danh sách chờ gộp thêm người quan tâm Supreme (plan = 'sp')
create or replace function public.admin_waitlist()
returns table (email text, plan text, created_at timestamptz)
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return query
    select w.email, w.plan, w.created_at from public.waitlist w
    union all
    select f.email, 'sp'::text, f.created_at from public.forum_waitlist f
    order by created_at desc limit 500;
end $$;
revoke all on function public.admin_waitlist() from public, anon;
grant execute on function public.admin_waitlist() to authenticated;
