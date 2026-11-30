-- Trang quản trị (admin.html): chỉ email trong bảng admins mới thêm/sửa/xóa tài liệu, tải PDF, cấp quyền thủ công, xem đơn hàng.
-- Chạy MỘT LẦN trong SQL Editor. An toàn khi chạy lại. Quyền được kiểm tra Ở MÁY CHỦ (RLS), không phải ở trình duyệt.

create table if not exists public.admins (email text primary key);
alter table public.admins enable row level security;             -- không có policy: người dùng không đọc trực tiếp được
revoke all on public.admins from anon, authenticated;
grant select on public.admins to service_role;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')))
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- Sản phẩm: admin được thêm/sửa/xóa và thấy cả sản phẩm đang ẩn
grant insert, update, delete on public.products to authenticated;
drop policy if exists "products_admin" on public.products;
create policy "products_admin" on public.products for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Quyền xem và đơn hàng: admin chỉ ĐỌC
drop policy if exists "entitlements_admin_read" on public.entitlements;
create policy "entitlements_admin_read" on public.entitlements for select to authenticated using (public.is_admin());
drop policy if exists "orders_admin_read" on public.orders;
create policy "orders_admin_read" on public.orders for select to authenticated using (public.is_admin());

-- Kho PDF: admin tải lên / sửa / xóa tệp trong kho premium-pdfs
drop policy if exists "premium_pdf_admin" on storage.objects;
create policy "premium_pdf_admin" on storage.objects for all to authenticated
  using (bucket_id = 'premium-pdfs' and public.is_admin())
  with check (bucket_id = 'premium-pdfs' and public.is_admin());

-- Cấp quyền thủ công qua trang admin (chỉ admin gọi được)
create or replace function public.admin_grant_access(p_email text, p_product text, p_days integer default null)
returns text language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return public.grant_access(p_email, p_product, p_days);
end $$;
revoke all on function public.admin_grant_access(text, text, integer) from public, anon;
grant execute on function public.admin_grant_access(text, text, integer) to authenticated;

-- BƯỚC CUỐI: thêm email của BẠN làm admin (thay bằng email Google bạn đăng nhập), rồi Run riêng câu này:
--   insert into public.admins (email) values ('email-cua-ban@gmail.com') on conflict do nothing;
