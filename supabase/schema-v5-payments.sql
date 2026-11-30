-- Thanh toán payOS: bảng đơn hàng + bảng cấu hình ưu đãi (một nguồn sự thật cho cả máy chủ và giao diện).
-- Chạy MỘT LẦN trong SQL Editor. An toàn khi chạy lại.

-- 1) Đơn hàng. Chỉ máy chủ (Edge Function dùng service_role) được ghi; người dùng chỉ đọc đơn của chính mình.
create table if not exists public.orders (
  id          bigint generated always as identity primary key,
  order_code  bigint not null unique,
  user_id     uuid not null references auth.users(id) on delete cascade,
  email       text,
  item        text not null,                  -- 'm3' | 'y1' | 'prod:<id sản phẩm>'
  amount      integer not null,               -- VND, do máy chủ quyết định
  status      text not null default 'PENDING',-- PENDING | PAID | CREATE_FAILED | AMOUNT_MISMATCH
  payos_ref   text,
  created_at  timestamptz not null default now(),
  paid_at     timestamptz
);
alter table public.orders enable row level security;
drop policy if exists "orders_own" on public.orders;
create policy "orders_own" on public.orders for select to authenticated using (user_id = auth.uid());
grant select on public.orders to authenticated;

-- 2) Cấu hình ưu đãi: MỘT dòng. Giao diện và máy chủ cùng đọc dòng này.
create table if not exists public.offer (
  id             integer primary key check (id = 1),
  promo_end      date,                        -- ngày kết thúc ưu đãi (giờ VN); NULL = không có ưu đãi
  promo_cap      integer,                     -- số suất ưu đãi; NULL hoặc 0 = không giới hạn
  price_m3_sale  integer not null default 268000,
  price_m3_list  integer not null default 668000,
  price_y1_sale  integer not null default 368000,
  price_y1_list  integer not null default 1268000
);
insert into public.offer (id) values (1) on conflict (id) do nothing;
alter table public.offer enable row level security;
drop policy if exists "offer_read" on public.offer;
create policy "offer_read" on public.offer for select to anon, authenticated using (true);
grant select on public.offer to anon, authenticated;

-- 3) Quyền cho vai trò máy chủ (Supabase mới không tự cấp cho bảng tạo bằng SQL)
grant usage on schema public to service_role;
grant all on public.orders, public.offer, public.entitlements, public.products to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Cách bật khuyến mãi THẬT (thay ngày và số suất của bạn):
--   update public.offer set promo_end = '2026-12-31', promo_cap = 100 where id = 1;
-- Tắt khuyến mãi:
--   update public.offer set promo_end = null, promo_cap = null where id = 1;
