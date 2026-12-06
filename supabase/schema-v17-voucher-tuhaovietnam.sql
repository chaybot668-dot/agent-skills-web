-- WISTONE CAPITAL: mã TUHAOVIETNAM riêng cho người Việt: đưa giá gói 6 tháng về 568.000 đ và gói 12 tháng về 688.000 đ.
-- Chạy trong Supabase > SQL Editor SAU KHI đã chạy schema-v16-vouchers.sql. An toàn khi chạy lại; KHÔNG xóa hay sửa dữ liệu cũ.
-- Mã kiểu "giá cố định theo gói": dù giá niêm yết VND của gói là bao nhiêu, khách nhập mã sẽ trả đúng 568.000 đ (6 tháng) hoặc 688.000 đ (12 tháng).
-- Mã không bao giờ làm TĂNG giá: nếu giá hiện tại đã thấp hơn mức cố định thì mã báo không áp dụng.
-- Gói 3 tháng và tài liệu PDF lẻ KHÔNG thuộc mã này. Mỗi tài khoản dùng 1 lần, không giới hạn tổng lượt, không hết hạn.

alter table public.vouchers add column if not exists plan_prices jsonb;   -- ví dụ {"m6":568000,"y1":688000}

alter table public.vouchers drop constraint if exists vouchers_kind_check;
alter table public.vouchers add constraint vouchers_kind_check check (kind in ('percent', 'amount', 'fixed'));

-- Với kind = 'fixed', cột value không dùng tới (đặt 1 cho hợp lệ); giá nằm trong plan_prices.
insert into public.vouchers (code, kind, value, max_uses, per_user, plans, plan_prices, expires_at, active, note)
values ('TUHAOVIETNAM', 'fixed', 1, null, 1, '{m6,y1}', '{"m6":568000,"y1":688000}'::jsonb, null, true, 'Mã riêng cho người Việt: 6 tháng 568.000, 12 tháng 688.000')
on conflict (code) do update set kind = excluded.kind, value = excluded.value, plans = excluded.plans, plan_prices = excluded.plan_prices, note = excluded.note;
-- (nếu bạn đã chạy bản cũ giảm 68%, lệnh trên tự chuyển nó sang giá cố định; lượt đã dùng và đơn cũ giữ nguyên)

-- Mã TEST10: giảm 10% cho MỌI gói và tài liệu, dùng để bạn tự mua thử (mỗi tài khoản 3 lần, tối đa 20 lượt, hết hạn cuối tháng 1/2027).
-- Khi thử xong có thể tắt tại trang quản trị > Mã giảm giá.
insert into public.vouchers (code, kind, value, max_uses, per_user, plans, expires_at, active, note)
values ('TEST10', 'percent', 10, 20, 3, null, '2027-01-31 16:59:59+00', true, 'Mã thử nghiệm giảm 10%')
on conflict (code) do nothing;

-- Kiểm tra:
select code, kind, plans, plan_prices, max_uses, per_user, expires_at, active from public.vouchers where code in ('TUHAOVIETNAM', 'TEST10');
