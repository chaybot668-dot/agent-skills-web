-- WISTONE CAPITAL: đưa GIÁ GỐC VND của gói 6 tháng, 12 tháng và các PDF bằng mức giá PayPal (USD) quy đổi.
-- Cách làm: giá VND = giá USD đang cài trong trang quản trị × tỷ giá, làm tròn tới 1.000 đ. Dữ liệu USD lấy trực tiếp từ hệ thống của bạn.
-- Mã TUHAOVIETNAM (schema-v17) sau đó đưa giá về 568.000 đ (6 tháng) và 688.000 đ (12 tháng) cho khách Việt.
-- Gói 3 tháng KHÔNG đổi (bạn chưa yêu cầu).
--
-- LÀM THEO HAI BƯỚC. Chạy BƯỚC 1 trước, xem kết quả, chỉ chạy BƯỚC 2 khi đồng ý. BƯỚC 2 SỬA DỮ LIỆU THẬT.
-- Muốn đổi tỷ giá: sửa số 25000 ở CẢ HAI bước.

-- ============ BƯỚC 1: XEM TRƯỚC (chỉ đọc, không đổi gì) ============
select 'Gói 6 tháng' as muc, price_m6_sale as gia_hien_tai_vnd, usd_m6_sale as gia_usd, (round(usd_m6_sale * 25000.0 / 1000) * 1000)::int as gia_goc_moi_vnd,
       round(100.0 * (1 - 568000.0 / (round(usd_m6_sale * 25000.0 / 1000) * 1000)), 1) as ty_le_giam_khi_dung_ma_pct
from public.offer
union all
select 'Gói 12 tháng', price_y1_sale, usd_y1_sale, (round(usd_y1_sale * 25000.0 / 1000) * 1000)::int,
       round(100.0 * (1 - 688000.0 / (round(usd_y1_sale * 25000.0 / 1000) * 1000)), 1)
from public.offer;

select id, title_vi, price_vnd as gia_hien_tai_vnd, price_usd as gia_usd, (round(price_usd * 25000.0 / 1000) * 1000)::int as gia_moi_vnd
from public.products where price_usd is not null and price_usd > 0 order by sort, id;

-- ============ BƯỚC 2: ÁP DỤNG (bỏ hai dấu /* và */ bao quanh khối dưới rồi chạy) ============
/*
update public.offer set
  price_m6_sale = (round(usd_m6_sale * 25000.0 / 1000) * 1000)::int,
  price_m6_list = greatest(price_m6_list, (round(usd_m6_sale * 25000.0 / 1000) * 1000)::int),
  price_y1_sale = (round(usd_y1_sale * 25000.0 / 1000) * 1000)::int,
  price_y1_list = greatest(price_y1_list, (round(usd_y1_sale * 25000.0 / 1000) * 1000)::int);

update public.products set price_vnd = (round(price_usd * 25000.0 / 1000) * 1000)::int
where price_usd is not null and price_usd > 0;

select price_m6_sale, price_m6_list, price_y1_sale, price_y1_list from public.offer;
*/
