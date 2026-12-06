-- WISTONE CAPITAL: gói 3 THÁNG cũng lấy giá gốc từ giá USD x 26.000 (giống 6 và 12 tháng),
-- và mã TUHAOVIETNAM đưa gói 3 tháng về 249.000 đ (bằng giá hiện tại; muốn mức khác, sửa số 249000 bên dưới).
-- SỬA DỮ LIỆU THẬT (bảng giá + mã). Chạy một lần; chạy lại vẫn an toàn.

select 'Gói 3 tháng' as muc, price_m3_sale as hien_tai, (round(usd_m3_sale * 26000.0 / 1000) * 1000)::int as gia_goc_moi from public.offer;

update public.offer set
  price_m3_sale = (round(usd_m3_sale * 26000.0 / 1000) * 1000)::int,
  price_m3_list = (round(usd_m3_sale * 26000.0 / 1000) * 1000)::int
where usd_m3_sale is not null;

update public.vouchers set
  plans = (select array_agg(distinct x) from unnest(coalesce(plans, '{}') || array['m3']) x),
  plan_prices = coalesce(plan_prices, '{}'::jsonb) || '{"m3":249000}'::jsonb,
  note = 'Mã riêng cho người Việt: 3 tháng 249.000, 6 tháng 568.000, 12 tháng 688.000'
where code = 'TUHAOVIETNAM';

select price_m3_sale, price_m3_list from public.offer;
select code, plans, plan_prices, active from public.vouchers where code = 'TUHAOVIETNAM';
