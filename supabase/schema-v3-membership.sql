-- Gói thành viên: một dòng quyền đặc biệt 'plan-all' mở TOÀN BỘ kho trong thời hạn gói.
-- Chạy MỘT LẦN trong SQL Editor (sau schema.sql). An toàn khi chạy lại.

-- Dòng sản phẩm đại diện cho gói. active = false nên KHÔNG hiện trong danh sách bán.
insert into public.products (id, title_vi, title_en, file_path, active, sort)
values ('plan-all', 'Gói thành viên', 'Membership', '-', false, -1)
on conflict (id) do nothing;

-- Quy tắc đọc tệp: có quyền theo từng tài liệu HOẶC có gói thành viên còn hạn.
drop policy if exists "premium_pdf_read" on storage.objects;
create policy "premium_pdf_read" on storage.objects for select to authenticated
using (
  bucket_id = 'premium-pdfs'
  and exists (
    select 1 from public.entitlements e
    where e.user_id = auth.uid()
      and (e.expires_at is null or e.expires_at > now())
      and (
        e.product_id = 'plan-all'
        or exists (select 1 from public.products p where p.id = e.product_id and p.file_path = storage.objects.name)
      )
  )
);

-- Cấp gói bằng tay sau khi nhận tiền (khách cần đăng nhập Google một lần trước):
--   select grant_access('email-khach@gmail.com', 'plan-all', 90);    -- gói 3 tháng
--   select grant_access('email-khach@gmail.com', 'plan-all', 365);   -- gói 12 tháng
