-- Tài liệu cấp cao: mỗi tài liệu có thể yêu cầu hạng tối thiểu để đọc (Gold trở lên, hoặc chỉ Diamond).
-- Quyền được kiểm tra Ở MÁY CHỦ (quy tắc đọc kho PDF), không chỉ ẩn trên giao diện.
-- Chạy MỘT LẦN trong SQL Editor, SAU schema-v10-tiers.sql (cần cột hạng của gói). An toàn khi chạy lại.
--
-- Cách dùng: trang quản trị, tab Tài liệu, sửa tài liệu, chọn "Cấp truy cập".
--   Tất cả các gói  = mọi thành viên có gói đều đọc được (mặc định, như trước đây)
--   Gold trở lên    = gói 6 tháng và 12 tháng
--   Chỉ Diamond     = chỉ gói 12 tháng
-- Người mua LẺ một tài liệu vẫn đọc được tài liệu đó bất kể hạng (họ đã trả tiền cho tài liệu).

create or replace function public.tier_rank(t text) returns integer
language sql immutable as $$ select case t when 'm3' then 1 when 'm6' then 2 when 'y1' then 3 else 0 end $$;

alter table public.products add column if not exists min_tier text;
alter table public.products drop constraint if exists products_min_tier_check;
alter table public.products add constraint products_min_tier_check check (min_tier is null or min_tier in ('m6', 'y1'));

drop policy if exists "premium_pdf_read" on storage.objects;
create policy "premium_pdf_read" on storage.objects for select to authenticated
using (
  bucket_id = 'premium-pdfs'
  and exists (
    select 1 from public.entitlements e
    where e.user_id = auth.uid()
      and (e.expires_at is null or e.expires_at > now())
      and (
        -- gói thành viên: đọc mọi tài liệu mà hạng của gói đủ yêu cầu
        (e.product_id = 'plan-all' and not exists (
          select 1 from public.products p
          where p.file_path = storage.objects.name and p.min_tier is not null
            and public.tier_rank(coalesce(e.tier, 'm3')) < public.tier_rank(p.min_tier)))
        -- mua lẻ: đọc đúng tài liệu đã mua
        or exists (select 1 from public.products p where p.id = e.product_id and p.file_path = storage.objects.name)
      )
  )
);
