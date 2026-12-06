-- WISTONE CAPITAL: mã giảm giá riêng cho người Việt: TUHAOVIETNAM, giảm 68%.
-- Chạy trong Supabase > SQL Editor SAU KHI đã chạy schema-v16-vouchers.sql. An toàn khi chạy lại: không ghi đè mã đã có.
-- Phạm vi: mọi gói thành viên và mọi tài liệu PDF thanh toán bằng VND (payOS). Không giới hạn tổng lượt, mỗi tài khoản dùng 1 lần, không hết hạn.
-- Muốn đổi sau này: vào trang quản trị > Mã giảm giá để tắt/bật mã (không xóa để giữ lịch sử đối soát).
insert into public.vouchers (code, kind, value, max_uses, per_user, plans, expires_at, active, note)
values ('TUHAOVIETNAM', 'percent', 68, null, 1, null, null, true, 'Mã riêng cho người Việt, giảm 68%')
on conflict (code) do nothing;

-- Kiểm tra:
select code, kind, value, max_uses, per_user, plans, expires_at, active from public.vouchers where code = 'TUHAOVIETNAM';
