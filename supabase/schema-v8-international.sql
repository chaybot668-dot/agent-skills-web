-- Gói bán cho khách nói tiếng Anh (USD): giá sửa được trong trang quản trị + danh sách chờ trong lúc chưa có cổng thanh toán quốc tế.
-- Chạy MỘT LẦN trong SQL Editor (sau v5, v6, v7). An toàn khi chạy lại.

-- 1) Giá USD cho 3 gói (số nguyên đô la). *_list là giá niêm yết, để NULL nếu không có (khi đó không hiện giá gạch).
alter table public.offer add column if not exists usd_m3_sale integer not null default 39;
alter table public.offer add column if not exists usd_m3_list integer;
alter table public.offer add column if not exists usd_m6_sale integer not null default 69;
alter table public.offer add column if not exists usd_m6_list integer;
alter table public.offer add column if not exists usd_y1_sale integer not null default 99;
alter table public.offer add column if not exists usd_y1_list integer;

-- 2) Danh sách chờ: khách tiếng Anh đã đăng nhập bấm "Notify me" khi chưa có thanh toán quốc tế
create table if not exists public.waitlist (
  id         bigint generated always as identity primary key,
  user_id    uuid not null unique references auth.users(id) on delete cascade,
  email      text,
  plan       text not null check (plan in ('m3', 'm6', 'y1')),
  created_at timestamptz not null default now()
);
alter table public.waitlist enable row level security;
grant select, insert, update on public.waitlist to authenticated;
grant all on public.waitlist to service_role;
grant usage, select on all sequences in schema public to service_role;
drop policy if exists "waitlist_own_read" on public.waitlist;
create policy "waitlist_own_read" on public.waitlist for select to authenticated using (user_id = auth.uid());
drop policy if exists "waitlist_own_insert" on public.waitlist;
create policy "waitlist_own_insert" on public.waitlist for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "waitlist_own_update" on public.waitlist;
create policy "waitlist_own_update" on public.waitlist for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "waitlist_admin_read" on public.waitlist;
create policy "waitlist_admin_read" on public.waitlist for select to authenticated using (public.is_admin());

-- 3) Thống kê tổng quan thêm số người trong danh sách chờ
create or replace function public.admin_stats() returns jsonb
language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  select jsonb_build_object(
    'revenue_total',  coalesce(sum(amount) filter (where status = 'PAID'), 0),
    'revenue_30d',    coalesce(sum(amount) filter (where status = 'PAID' and paid_at > now() - interval '30 days'), 0),
    'orders_paid',    count(*) filter (where status = 'PAID'),
    'orders_pending', count(*) filter (where status = 'PENDING' and created_at > now() - interval '1 day'),
    'orders_issue',   count(*) filter (where status in ('AMOUNT_MISMATCH', 'CREATE_FAILED')),
    'members_active', (select count(*) from public.entitlements where product_id = 'plan-all' and (expires_at is null or expires_at > now())),
    'waitlist',       (select count(*) from public.waitlist)
  ) into r from public.orders;
  return r;
end $$;
revoke all on function public.admin_stats() from public, anon;
grant execute on function public.admin_stats() to authenticated;

-- 4) Danh sách chờ cho trang quản trị (email, gói quan tâm)
create or replace function public.admin_waitlist()
returns table (email text, plan text, created_at timestamptz)
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return query select w.email, w.plan, w.created_at from public.waitlist w order by w.created_at desc limit 500;
end $$;
revoke all on function public.admin_waitlist() from public, anon;
grant execute on function public.admin_waitlist() to authenticated;
