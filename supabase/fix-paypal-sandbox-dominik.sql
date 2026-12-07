-- Xử lý 3 đơn PayPal $99 (ngày 01/12/2026) của dominikinvest268@gmail.com. Chạy SAU schema-v30.
-- CHỈ chạy khi Sếp đã xác nhận đây là tiền THỬ NGHIỆM (PayPal sandbox), không có tiền thật về tài khoản PayPal live.

-- Bước 1 (bắt buộc): đánh dấu là đơn thử -> không còn được trừ tiền khi nâng cấp Supreme.
update public.orders set sandbox = true
where provider = 'paypal' and currency = 'USD' and status = 'PAID'
  and user_id = (select id from auth.users where lower(email) = 'dominikinvest268@gmail.com')
  and paid_at between '2026-12-01 08:00:00+00' and '2026-12-01 09:00:00+00';

-- Bước 2 (tùy Sếp): thu hồi 3 năm Academy cấp bằng tiền ảo. Bỏ dấu -- ở dòng dưới nếu muốn thu hồi.
-- update public.entitlements set expires_at = now() where product_id = 'plan-all' and user_id = (select id from auth.users where lower(email) = 'dominikinvest268@gmail.com');

-- Kiểm tra
select order_code, item, amount, currency, status, sandbox, paid_at from public.orders
where user_id = (select id from auth.users where lower(email) = 'dominikinvest268@gmail.com') order by created_at;
