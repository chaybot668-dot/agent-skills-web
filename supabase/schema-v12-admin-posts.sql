-- Quản trị viên mặc định + công cụ đăng bài có ảnh và gắn tag @everyone (thông báo tới mọi thành viên Supreme).
-- Chạy MỘT LẦN trong SQL Editor, SAU schema-v11-forum.sql. An toàn khi chạy lại.

-- 1) Quản trị viên mặc định (đăng nhập Google bằng đúng email này sẽ có mọi quyền quản trị)
insert into public.admins (email) values ('blueinvest0046@gmail.com') on conflict do nothing;

-- 2) Bài viết có ảnh (đường dẫn trong kho forum-images) và cờ gắn tag @everyone
alter table public.forum_posts add column if not exists images text[] not null default '{}';
alter table public.forum_posts add column if not exists notify boolean not null default false;

-- 3) Kho ảnh riêng tư: chỉ thành viên Supreme (và admin) xem được; chỉ admin tải lên, sửa, xóa
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('forum-images', 'forum-images', false, 6291456, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types, public = false;
drop policy if exists "forum_img_read" on storage.objects;
create policy "forum_img_read" on storage.objects for select to authenticated
  using (bucket_id = 'forum-images' and public.forum_ok());
drop policy if exists "forum_img_admin" on storage.objects;
create policy "forum_img_admin" on storage.objects for all to authenticated
  using (bucket_id = 'forum-images' and public.is_admin())
  with check (bucket_id = 'forum-images' and public.is_admin());

-- 4) Đã đọc: mỗi người một dòng cho mỗi bài đã mở (để nhắc những ai chưa xem bài được gắn tag)
create table if not exists public.forum_post_reads (
  user_id uuid not null references auth.users(id) on delete cascade,
  post_id bigint not null references public.forum_posts(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (user_id, post_id)
);
alter table public.forum_post_reads enable row level security;
grant select, insert on public.forum_post_reads to authenticated;
grant all on public.forum_post_reads to service_role;
drop policy if exists "fpr_own_read" on public.forum_post_reads;
create policy "fpr_own_read" on public.forum_post_reads for select to authenticated using (user_id = auth.uid());
drop policy if exists "fpr_own_insert" on public.forum_post_reads;
create policy "fpr_own_insert" on public.forum_post_reads for insert to authenticated with check (user_id = auth.uid() and public.forum_ok());

-- 5) Thông báo chưa đọc: các bài admin đã gắn tag @everyone trong 30 ngày qua mà người này chưa mở
create or replace function public.forum_unread()
returns table (id bigint, title text, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.forum_ok() then return; end if;
  return query
    select p.id, p.title, p.created_at from public.forum_posts p
    where p.notify and p.user_id <> auth.uid() and p.created_at > now() - interval '30 days'
      and not exists (select 1 from public.forum_post_reads r where r.user_id = auth.uid() and r.post_id = p.id)
    order by p.created_at desc limit 10;
end $$;
revoke all on function public.forum_unread() from public, anon;
grant execute on function public.forum_unread() to authenticated;

-- 6) Kiểm tra phía máy chủ khi đăng bài (thay bản trong v11): thêm ảnh và tag, chỉ admin được dùng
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

  -- ảnh và tag @everyone: chỉ quản trị viên
  if new.images is null or not staff then new.images := '{}'; end if;
  if cardinality(new.images) > 4 then raise exception 'Tối đa 4 ảnh mỗi bài'; end if;
  if exists (select 1 from unnest(new.images) i where i !~ '^[A-Za-z0-9_./-]{3,200}$' or i like '%..%' or i not like new.user_id::text || '/%') then
    raise exception 'Đường dẫn ảnh không hợp lệ';
  end if;
  new.notify := staff and coalesce(new.notify, false) and new.kind in ('announce', 'thread');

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

  if staff and new.parent_id is not null then update public.forum_posts set keep = true where id = new.parent_id; end if;
  return new;
end $$;

-- Khi sửa: admin chỉ đổi được tiêu đề, nội dung, ghim; ảnh và cờ tag giữ nguyên
create or replace function public.forum_before_update() returns trigger
language plpgsql as $$
begin
  new.user_id := old.user_id; new.kind := old.kind; new.parent_id := old.parent_id; new.author_name := old.author_name;
  new.author_tier := old.author_tier; new.is_staff := old.is_staff; new.created_at := old.created_at;
  new.images := old.images; new.notify := old.notify;
  if new.body is null or length(btrim(new.body)) < 1 or length(new.body) > 3000 then raise exception 'Nội dung phải từ 1 đến 3000 ký tự'; end if;
  new.body := btrim(new.body);
  return new;
end $$;
