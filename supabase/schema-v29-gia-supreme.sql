-- WISTONE · schema v29: bảng giá Supreme mới (tỷ giá 26.000 đ/USD)
--   Supreme 1 năm      $468   = 12.168.000 đ
--   Supreme Elite 3 năm $668  = 17.368.000 đ
--   Supreme Legacy trọn đời $2,568 = 66.768.000 đ
-- Máy chủ thanh toán (create-payment) đọc giá từ bảng này, nên chạy xong là giá mới áp dụng ngay cho đơn mới.
-- Đơn đã thanh toán trước đó không bị ảnh hưởng. Chạy lại nhiều lần vẫn an toàn.
update public.supreme_offer set usd_sp1 = 468, usd_sp3 = 668, usd_spl = 2568, rate = 26000, updated_at = now() where id = 1;
alter table public.supreme_offer alter column usd_sp1 set default 468;
alter table public.supreme_offer alter column usd_sp3 set default 668;
alter table public.supreme_offer alter column usd_spl set default 2568;
select usd_sp1, usd_sp3, usd_spl, rate, open from public.supreme_offer;
