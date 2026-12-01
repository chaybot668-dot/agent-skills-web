-- Gói 6 tháng cho khách Việt Nam (VND) + đặt lại mức giá VND theo ba hạng Bạc / Vàng / Kim cương.
-- Chạy MỘT LẦN trong SQL Editor (sau v5, v7). An toàn khi chạy lại: chỉ đặt giá mới ở lần đầu tiên thêm cột, các lần sau không ghi đè giá bạn đã chỉnh trong trang quản trị.
--
-- QUAN TRỌNG: deploy lại hai hàm create-payment và payos-webhook (đã hỗ trợ gói 6 tháng) TRƯỚC khi chạy file này.
--
-- Mức giá mới:   3 tháng   bán 249.000 đ   (niêm yết 299.000 đ)
--                6 tháng   bán 449.000 đ   (niêm yết 549.000 đ)
--               12 tháng   bán 799.000 đ   (niêm yết 999.000 đ)
-- Chưa đặt hạn khuyến mãi thì khách trả GIÁ BÁN và trang KHÔNG hiện giá gạch. Giá niêm yết chỉ được dùng/hiện khi bạn đặt ngày kết thúc khuyến mãi thật.
do $$
begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'offer' and column_name = 'price_m6_sale') then
    alter table public.offer add column price_m6_sale integer not null default 449000;
    alter table public.offer add column price_m6_list integer not null default 549000;
    update public.offer set
      price_m3_sale = 249000, price_m3_list = 299000,
      price_m6_sale = 449000, price_m6_list = 549000,
      price_y1_sale = 799000, price_y1_list = 999000
    where id = 1;
  end if;
end $$;
