-- Chạy MỘT LẦN nếu bạn đã chạy schema.sql bản đầu (chưa có cột nhóm và cấp độ). An toàn khi chạy lại.
alter table public.products add column if not exists category text;   -- foundation | strategy | risk | tools
alter table public.products add column if not exists level    text;   -- beginner | intermediate | advanced
