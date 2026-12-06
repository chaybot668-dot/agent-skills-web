-- WISTONE CAPITAL: GIÁ GỐC VND của gói 6 tháng, 12 tháng và các PDF = giá PayPal (USD) x 26.000, làm tròn 1.000 đ.
-- Mã TUHAOVIETNAM (schema-v17) tự gắn cho khách Việt đã đăng nhập và đưa giá về 568.000 đ (6 tháng), 688.000 đ (12 tháng).
-- Gói 3 tháng KHÔNG đổi. File này SỬA DỮ LIỆU THẬT (bảng giá). Chạy MỘT lần; chạy lại vẫn an toàn.
-- Muốn đổi tỷ giá: sửa số 26000 ở mọi chỗ bên dưới.

-- Xem trước (chạy dòng này trước nếu muốn):
select 'Gói 6 tháng' as muc, price_m6_sale as hien_tai, (round(usd_m6_sale * 26000.0 / 1000) * 1000)::int as gia_goc_moi from public.offer
union all select 'Gói 12 tháng', price_y1_sale, (round(usd_y1_sale * 26000.0 / 1000) * 1000)::int from public.offer;

update public.offer set
  price_m6_sale = (round(usd_m6_sale * 26000.0 / 1000) * 1000)::int,
  price_m6_list = (round(usd_m6_sale * 26000.0 / 1000) * 1000)::int,
  price_y1_sale = (round(usd_y1_sale * 26000.0 / 1000) * 1000)::int,
  price_y1_list = (round(usd_y1_sale * 26000.0 / 1000) * 1000)::int
where usd_m6_sale is not null and usd_y1_sale is not null;

update public.products set price_vnd = (round(price_usd * 26000.0 / 1000) * 1000)::int
where price_usd is not null and price_usd > 0;

select price_m6_sale, price_m6_list, price_y1_sale, price_y1_list from public.offer;
