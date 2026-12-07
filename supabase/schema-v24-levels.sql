-- WISTONE CAPITAL · v24: cấp độ 9 bậc tính cả tương tác Supreme Lounge + tên ADMIN cố định "WISTONE"
-- Chạy SAU schema-v23-profiles.sql. Chạy lại nhiều lần vẫn an toàn.
--
-- Cách cộng EXP từ Lounge (máy chủ tự tính, người dùng không tự cộng được):
--   mở chủ đề mới            +15  (nội dung ≥ 20 ký tự)
--   trả lời                  +5   (nội dung ≥ 10 ký tự)
--   được người khác trả lời  +3   cho tác giả chủ đề (tự trả lời chủ đề của mình không tính)
--   tối đa 60 EXP mỗi ngày từ Lounge; bài trùng nội dung trong 24 giờ không tính;
--   bài bị xóa trong vòng 7 ngày thì điểm của bài đó bị thu hồi (chống đăng rồi xóa để cày điểm).
--   ADMIN không tham gia xếp cấp.
-- Ngưỡng cấp (giống profile.js / learn.js): 0 · 100 · 300 · 600 · 1000 · 1600 · 2500 · 4000 · 8000 (cấp 9 Huyền thoại)

-- 1) Sổ điểm Lounge
create table if not exists public.forum_xp (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  post_id    bigint,                        -- bài tạo ra điểm (không khóa ngoại: bài bị dọn sau 30 ngày thì điểm vẫn giữ)
  reason     text not null check (reason in ('thread', 'reply', 'got_reply')),
  pts        integer not null check (pts between 0 and 100),
  day        date not null default (now() at time zone 'Asia/Ho_Chi_Minh')::date,
  created_at timestamptz not null default now()
);
create index if not exists forum_xp_user_idx on public.forum_xp (user_id, day);
create index if not exists forum_xp_post_idx on public.forum_xp (post_id);
alter table public.forum_xp enable row level security;
revoke all on public.forum_xp from anon, authenticated;
grant all on public.forum_xp to service_role;
drop policy if exists "forum_xp_admin" on public.forum_xp;
create policy "forum_xp_admin" on public.forum_xp for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, delete on public.forum_xp to authenticated;   -- chỉ ADMIN đọc/xóa được nhờ policy ở trên

-- 2) Ghi điểm khi có bài mới
create or replace function public.forum_xp_award(p_user uuid, p_post bigint, p_reason text, p_pts integer)
returns void language plpgsql security definer set search_path = public as $$
declare today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date; used integer; give integer;
begin
  if p_user is null or p_pts <= 0 then return; end if;
  if exists (select 1 from public.admins a join auth.users u on lower(u.email) = lower(a.email) where u.id = p_user) then return; end if;
  select coalesce(sum(pts), 0) into used from public.forum_xp where user_id = p_user and day = today;
  give := least(p_pts, 60 - used);
  if give > 0 then insert into public.forum_xp (user_id, post_id, reason, pts, day) values (p_user, p_post, p_reason, give, today); end if;
end $$;
revoke all on function public.forum_xp_award(uuid, bigint, text, integer) from public, anon, authenticated;

create or replace function public.forum_xp_on_post() returns trigger
language plpgsql security definer set search_path = public as $$
declare owner uuid; dup boolean;
begin
  select exists (select 1 from public.forum_posts p where p.user_id = new.user_id and p.id <> new.id
                   and p.created_at > now() - interval '24 hours' and lower(btrim(p.body)) = lower(btrim(new.body))) into dup;
  if dup then return new; end if;
  if new.kind = 'thread' and char_length(btrim(new.body)) >= 20 then
    perform public.forum_xp_award(new.user_id, new.id, 'thread', 15);
  elsif new.kind = 'reply' and char_length(btrim(new.body)) >= 10 then
    perform public.forum_xp_award(new.user_id, new.id, 'reply', 5);
    select user_id into owner from public.forum_posts where id = new.parent_id;
    if owner is not null and owner <> new.user_id then perform public.forum_xp_award(owner, new.id, 'got_reply', 3); end if;
  end if;
  return new;
end $$;
drop trigger if exists forum_xp_after_insert on public.forum_posts;
create trigger forum_xp_after_insert after insert on public.forum_posts for each row execute function public.forum_xp_on_post();

create or replace function public.forum_xp_on_delete() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.created_at > now() - interval '7 days' then delete from public.forum_xp where post_id = old.id; end if;
  return old;
end $$;
drop trigger if exists forum_xp_after_delete on public.forum_posts;
create trigger forum_xp_after_delete after delete on public.forum_posts for each row execute function public.forum_xp_on_delete();

-- 3) EXP Lounge của chính mình (lớp học cộng với EXP bài học)
create or replace function public.my_forum_xp() returns integer
language sql stable security definer set search_path = public as $$
  select coalesce(sum(pts), 0)::int from public.forum_xp where user_id = auth.uid();
$$;
revoke all on function public.my_forum_xp() from public, anon;
grant execute on function public.my_forum_xp() to authenticated;

-- 4) forum_people: EXP = bài học + Lounge; ADMIN luôn hiện tên WISTONE
create or replace function public.forum_people(p_ids uuid[]) returns table (
  user_id uuid, display_name text, avatar_path text, bio text, location text, is_admin boolean, plan text, exp integer, tier text, joined timestamptz
)
language sql stable security definer set search_path = public, auth as $$
  select u.id,
         case when exists (select 1 from public.admins a where lower(a.email) = lower(u.email)) then 'WISTONE'
              else coalesce(p.display_name, nullif(btrim(u.raw_user_meta_data ->> 'full_name'), ''), nullif(btrim(u.raw_user_meta_data ->> 'name'), ''), 'Member') end,
         p.avatar_path, coalesce(p.bio, ''), coalesce(p.location, ''),
         exists (select 1 from public.admins a where lower(a.email) = lower(u.email)),
         (select m.plan from public.supreme_members m join public.entitlements e on e.user_id = m.user_id and e.product_id = 'plan-forum'
            where m.user_id = u.id and (e.expires_at is null or e.expires_at > now()) limit 1),
         (coalesce((select sum(l.exp)::int from public.supreme_progress sp join public.supreme_lessons l on l.id = sp.lesson_id
            where sp.user_id = u.id and sp.done and l.published), 0)
          + coalesce((select sum(x.pts)::int from public.forum_xp x where x.user_id = u.id), 0))::int,
         (select e.tier from public.entitlements e where e.user_id = u.id and e.product_id = 'plan-all' and (e.expires_at is null or e.expires_at > now()) limit 1),
         u.created_at
  from auth.users u left join public.profiles p on p.user_id = u.id
  where u.id = any(p_ids[1:200]) and (public.forum_ok() or public.is_admin());
$$;
revoke all on function public.forum_people(uuid[]) from public, anon;
grant execute on function public.forum_people(uuid[]) to authenticated;

-- 5a) Cho phép tên ADMIN dành riêng cho tài khoản quản trị (và khi chạy trong SQL Editor)
-- Làm sạch dữ liệu phía máy chủ: bỏ khoảng trắng thừa; thành viên thường không được tự đặt tên giả danh quản trị
create or replace function public.profiles_clean() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.display_name := nullif(regexp_replace(btrim(coalesce(new.display_name, '')), '\s+', ' ', 'g'), '');
  new.bio := btrim(coalesce(new.bio, ''));
  new.location := btrim(coalesce(new.location, ''));
  new.updated_at := now();
  if new.display_name is not null and not public.is_admin() and auth.uid() is not null
     and not exists (select 1 from auth.users u join public.admins a on lower(a.email) = lower(u.email) where u.id = new.user_id)
     and lower(new.display_name) ~ '(admin|wistone|quản trị|quan tri|moderator|support)' then
    raise exception 'Tên này dành cho quản trị viên, vui lòng chọn tên khác';
  end if;
  return new;
end $$;

-- 5) Tên ADMIN: WISTONE (bài mới của ADMIN cũng ký WISTONE)
update public.profiles p set display_name = 'WISTONE', updated_at = now()
  from auth.users u join public.admins a on lower(a.email) = lower(u.email)
  where p.user_id = u.id;
insert into public.profiles (user_id, display_name)
  select u.id, 'WISTONE' from auth.users u join public.admins a on lower(a.email) = lower(u.email)
  on conflict (user_id) do nothing;

-- Kiểm tra
select (select count(*) from public.forum_xp) as xp_rows,
       (select string_agg(display_name, ', ') from public.profiles p join auth.users u on u.id = p.user_id join public.admins a on lower(a.email) = lower(u.email)) as admin_names;
