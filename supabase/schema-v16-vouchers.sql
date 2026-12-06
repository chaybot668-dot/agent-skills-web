-- WISTONE CAPITAL: mã giảm giá (voucher) cho thanh toán payOS (VND).
-- Chạy trong Supabase > SQL Editor. An toàn khi chạy lại (idempotent). KHÔNG xóa hay sửa dữ liệu cũ.
-- Giá cuối cùng do MÁY CHỦ tính (hàm create-payment); trình duyệt không thể tự đặt số tiền.

create table if not exists public.vouchers (
  code        text primary key check (code = upper(code) and code ~ '^[A-Z0-9_-]{3,32}$'),
  kind        text not null check (kind in ('percent','amount')),   -- percent: giảm theo %, amount: giảm số tiền VND cố định
  value       integer not null check (value > 0),
  max_uses    integer check (max_uses is null or max_uses > 0),      -- null = không giới hạn tổng lượt
  per_user    integer not null default 1 check (per_user > 0),       -- số lần mỗi tài khoản được dùng
  min_amount  integer not null default 0 check (min_amount >= 0),    -- đơn tối thiểu (VND, theo giá trước giảm)
  plans       text[],                                                 -- null = mọi gói thành viên; ví dụ {'m6','y1'}
  starts_at   timestamptz,
  expires_at  timestamptz,
  active      boolean not null default true,
  note        text,
  created_at  timestamptz not null default now(),
  constraint vouchers_pct_ok check (kind <> 'percent' or value <= 90)   -- tối đa giảm 90%
);

alter table public.vouchers enable row level security;
-- Khách KHÔNG đọc được bảng này (tránh lộ danh sách mã). Chỉ quản trị đọc/ghi; hàm máy chủ dùng service_role.
drop policy if exists "vouchers_admin" on public.vouchers;
create policy "vouchers_admin" on public.vouchers for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.vouchers to authenticated;
grant all on public.vouchers to service_role;

-- Ghi lại mã đã dùng trên từng đơn: để đếm lượt dùng và đối soát.
alter table public.orders add column if not exists voucher_code text;
alter table public.orders add column if not exists discount integer not null default 0;
alter table public.orders add column if not exists list_amount integer;   -- số tiền trước khi giảm
create index if not exists orders_voucher_idx on public.orders (voucher_code) where voucher_code is not null;

-- Ví dụ tạo mã (bỏ dấu -- để chạy): giảm 10%, tối đa 100 lượt, hết hạn cuối năm 2026, chỉ gói 6 và 12 tháng.
-- insert into public.vouchers (code, kind, value, max_uses, plans, expires_at, note)
-- values ('WISTONE10', 'percent', 10, 100, '{m6,y1}', '2026-12-31 16:59:59+00', 'Mã mở đầu');

-- Chống dò mã: ghi lại các lần nhập mã sai (chỉ máy chủ đọc/ghi). Hàm create-payment chặn 10 lần sai / 10 phút / tài khoản.
create table if not exists public.voucher_tries (
  id      bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  at      timestamptz not null default now()
);
create index if not exists voucher_tries_user_at on public.voucher_tries (user_id, at desc);
alter table public.voucher_tries enable row level security;   -- không có policy cho khách: chỉ service_role truy cập
grant all on public.voucher_tries to service_role;
