-- Đếm số suất gói thành viên đã cấp, để hiển thị "Còn N/CAP suất ưu đãi" bằng DỮ LIỆU THẬT.
-- Chạy MỘT LẦN trong SQL Editor. Chỉ trả về MỘT SỐ (không lộ thông tin ai). An toàn khi chạy lại.
create or replace function public.offer_claimed() returns integer
language sql security definer set search_path = public as $$
  select count(*)::int from public.entitlements where product_id = 'plan-all'
$$;
revoke all on function public.offer_claimed() from public, anon;
grant execute on function public.offer_claimed() to authenticated;
-- Lưu ý: số này đếm TẤT CẢ dòng 'plan-all' đang có (kể cả gia hạn). Nếu muốn chỉ đếm từ ngày bắt đầu khuyến mãi,
-- đổi thành:  ... where product_id = 'plan-all' and created_at >= '2026-12-01'
