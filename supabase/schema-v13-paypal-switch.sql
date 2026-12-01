-- Công tắc bật/tắt thanh toán PayPal cho khách tiếng Anh, đổi ngay trong trang quản trị (không cần sửa code hay deploy lại).
-- Chạy MỘT LẦN trong SQL Editor (sau v7, v8). An toàn khi chạy lại. Mặc định TẮT: khách chỉ thấy nút "Notify me" cho tới khi bạn bật.
alter table public.offer add column if not exists paypal_on boolean not null default false;
