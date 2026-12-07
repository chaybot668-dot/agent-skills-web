-- WISTONE CAPITAL: hồ sơ cá nhân (tên gọi, ảnh đại diện, giới thiệu) + huy hiệu trong Supreme Lounge theo cấp EXP và gói.
-- Chạy MỘT LẦN trong Supabase > SQL Editor, SAU schema-v22-supreme-learn.sql. An toàn khi chạy lại, không xóa dữ liệu cũ.

-- 0) Quản trị viên (giữ nguyên như schema-v12; chạy lại không sao)
insert into public.admins (email) values ('blueinvest0046@gmail.com') on conflict do nothing;

-- 1) Hồ sơ: mỗi tài khoản một dòng. Thành viên đã đăng nhập đọc được tên, ảnh, giới thiệu của nhau; chỉ chủ hồ sơ (hoặc admin) sửa.
create table if not exists public.profiles (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) between 2 and 40),
  avatar_path  text check (avatar_path is null or avatar_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9_.-]{3,80}$'),
  bio          text not null default '' check (char_length(bio) <= 280),
  location     text not null default '' check (char_length(location) <= 60),
  updated_at   timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "profiles_read" on public.profiles;
create policy "profiles_read" on public.profiles for select to authenticated using (true);
drop policy if exists "profiles_own_ins" on public.profiles;
create policy "profiles_own_ins" on public.profiles for insert to authenticated with check (user_id = auth.uid() or public.is_admin());
drop policy if exists "profiles_own_upd" on public.profiles;
create policy "profiles_own_upd" on public.profiles for update to authenticated using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;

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
drop trigger if exists profiles_clean on public.profiles;
create trigger profiles_clean before insert or update on public.profiles for each row execute function public.profiles_clean();

-- 2) Kho ảnh đại diện: công khai để hiện nhanh; mỗi người chỉ ghi vào thư mục mang mã tài khoản của mình; tối đa 2 MB
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "avatars_own_write" on storage.objects;
create policy "avatars_own_write" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "avatars_own_update" on storage.objects;
create policy "avatars_own_update" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "avatars_own_delete" on storage.objects;
create policy "avatars_own_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- 3) Huy hiệu của những người đang có bài trong Lounge: tên, ảnh, quản trị viên hay không, gói Supreme, tổng EXP, hạng Academy.
--    Chỉ trả về thông tin hiển thị (không email). Chỉ thành viên Supreme (forum_ok) hoặc admin gọi được.
create or replace function public.forum_people(p_ids uuid[]) returns table (
  user_id uuid, display_name text, avatar_path text, bio text, location text, is_admin boolean, plan text, exp integer, tier text, joined timestamptz
)
language sql stable security definer set search_path = public, auth as $$
  select u.id,
         coalesce(p.display_name, nullif(btrim(u.raw_user_meta_data ->> 'full_name'), ''), nullif(btrim(u.raw_user_meta_data ->> 'name'), ''), 'Member'),
         p.avatar_path, coalesce(p.bio, ''), coalesce(p.location, ''),
         exists (select 1 from public.admins a where lower(a.email) = lower(u.email)),
         (select m.plan from public.supreme_members m join public.entitlements e on e.user_id = m.user_id and e.product_id = 'plan-forum'
            where m.user_id = u.id and (e.expires_at is null or e.expires_at > now()) limit 1),
         coalesce((select sum(l.exp)::int from public.supreme_progress sp join public.supreme_lessons l on l.id = sp.lesson_id
            where sp.user_id = u.id and sp.done and l.published), 0),
         (select e.tier from public.entitlements e where e.user_id = u.id and e.product_id = 'plan-all' and (e.expires_at is null or e.expires_at > now()) limit 1),
         u.created_at
  from auth.users u left join public.profiles p on p.user_id = u.id
  where u.id = any(p_ids[1:200]) and (public.forum_ok() or public.is_admin());
$$;
revoke all on function public.forum_people(uuid[]) from public, anon;
grant execute on function public.forum_people(uuid[]) to authenticated;

-- 4) Bài mới của quản trị viên ký bằng tên trong hồ sơ (ví dụ "Tấn Lộc") thay vì "WISTONE CAPITAL"; thành viên ký bằng tên hồ sơ
create or replace function public.forum_author_name() returns trigger
language plpgsql security definer set search_path = public as $$
declare dn text;
begin
  select display_name into dn from public.profiles where user_id = new.user_id;
  if dn is not null then new.author_name := left(dn, 60); end if;
  return new;
end $$;
drop trigger if exists forum_author_name on public.forum_posts;
-- tên trigger bắt đầu bằng "forum_z" để chạy SAU forum_before_insert (Postgres chạy trigger theo thứ tự tên)
drop trigger if exists forum_z_author_name on public.forum_posts;
create trigger forum_z_author_name before insert on public.forum_posts for each row execute function public.forum_author_name();

-- 5) Đặt tên hiển thị cho quản trị viên chính
insert into public.profiles (user_id, display_name)
select id, 'WISTONE' from auth.users where lower(email) = 'blueinvest0046@gmail.com'
on conflict (user_id) do update set display_name = 'WISTONE';

-- Kiểm tra nhanh
select (select count(*) from public.profiles) as so_ho_so,
       (select display_name from public.profiles p join auth.users u on u.id = p.user_id where lower(u.email) = 'blueinvest0046@gmail.com') as ten_admin;
