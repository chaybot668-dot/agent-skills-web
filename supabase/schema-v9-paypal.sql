-- Thanh toán PayPal (USD): đơn hàng ghi rõ cổng + loại tiền; thống kê doanh thu tách VND / USD.
-- Chạy MỘT LẦN trong SQL Editor (sau v5 đến v8). An toàn khi chạy lại.

alter table public.orders add column if not exists provider text not null default 'payos';
alter table public.orders add column if not exists currency text not null default 'VND';
alter table public.orders add column if not exists provider_ref text;
create index if not exists orders_provider_ref_idx on public.orders (provider_ref);

-- Giá riêng bằng USD cho từng tài liệu lẻ (để trống = chưa bán lẻ bằng USD)
alter table public.products add column if not exists price_usd integer;

-- Thống kê tổng quan: doanh thu tách theo loại tiền (đơn cũ mặc định VND)
create or replace function public.admin_stats() returns jsonb
language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  select jsonb_build_object(
    'revenue_total',  coalesce(sum(amount) filter (where status = 'PAID' and currency = 'VND'), 0),
    'revenue_30d',    coalesce(sum(amount) filter (where status = 'PAID' and currency = 'VND' and paid_at > now() - interval '30 days'), 0),
    'revenue_usd_total', coalesce(sum(amount) filter (where status = 'PAID' and currency = 'USD'), 0),
    'revenue_usd_30d',   coalesce(sum(amount) filter (where status = 'PAID' and currency = 'USD' and paid_at > now() - interval '30 days'), 0),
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
