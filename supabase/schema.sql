-- WISTONE CAPITAL: khu thành viên (đăng nhập Google + tài liệu trả phí).
-- Chạy toàn bộ tệp này một lần trong Supabase > SQL Editor.
-- Quyền xem do MÁY CHỦ quyết định (Row Level Security + Storage policy), không phải mã trên trình duyệt.

create table if not exists public.products (
  id          text primary key,                 -- ví dụ: 'pdf-cam-nang-01'
  title_vi    text not null,
  title_en    text not null,
  desc_vi     text,
  desc_en     text,
  price_vnd   integer,
  price_usd   numeric(10,2),
  buy_url_vi  text,                             -- trang thanh toán cho khách Việt (QR)
  buy_url_en  text,                             -- trang thanh toán cho khách quốc tế
  file_path   text not null,                    -- đường dẫn trong bucket premium-pdfs, ví dụ 'cam-nang-01.pdf'
  pages       integer,
  category    text,                             -- foundation | strategy | risk | tools (để lọc trong kho)
  level       text,                             -- beginner | intermediate | advanced
  active      boolean not null default true,
  sort        integer not null default 0
);

create table if not exists public.entitlements (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  product_id  text not null references public.products(id) on delete cascade,
  source      text,                             -- 'manual', 'sepay', 'lemonsqueezy'...
  expires_at  timestamptz,                      -- null = vĩnh viễn (mua lẻ); có ngày = gói thuê bao
  created_at  timestamptz not null default now(),
  unique (user_id, product_id)
);

alter table public.products     enable row level security;
alter table public.entitlements enable row level security;

-- Cấp quyền gọi API ở mức bảng (Supabase mới không tự cấp). Quyền ĐỌC vẫn bị Row Level Security bên dưới giới hạn lại.
-- Cố ý KHÔNG cấp insert/update/delete và KHÔNG cấp cho 'anon' (người chưa đăng nhập).
grant usage on schema public to authenticated;
grant select on public.products, public.entitlements to authenticated;

-- Người đã đăng nhập xem được danh sách sản phẩm đang bán.
drop policy if exists "products_read" on public.products;
create policy "products_read" on public.products for select to authenticated using (active);

-- Mỗi người chỉ thấy quyền của chính mình. KHÔNG có policy insert/update/delete:
-- chỉ bạn (dashboard) hoặc máy chủ thanh toán (service_role) mới cấp được quyền.
drop policy if exists "entitlements_own" on public.entitlements;
create policy "entitlements_own" on public.entitlements for select to authenticated using (user_id = auth.uid());

-- Kho PDF riêng tư.
insert into storage.buckets (id, name, public) values ('premium-pdfs', 'premium-pdfs', false)
on conflict (id) do update set public = false;

-- Chỉ đọc được tệp nếu người dùng đang có quyền còn hạn với sản phẩm trỏ tới tệp đó.
drop policy if exists "premium_pdf_read" on storage.objects;
create policy "premium_pdf_read" on storage.objects for select to authenticated
using (
  bucket_id = 'premium-pdfs'
  and exists (
    select 1 from public.products p
    join public.entitlements e on e.product_id = p.id
    where p.file_path = storage.objects.name
      and e.user_id = auth.uid()
      and (e.expires_at is null or e.expires_at > now())
  )
);

-- Cấp quyền bằng tay theo email (dùng sau khi nhận được tiền). Chỉ chạy được bằng SQL Editor / service_role.
create or replace function public.grant_access(p_email text, p_product text, p_days integer default null)
returns text language plpgsql security definer set search_path = public, auth as $$
declare uid uuid;
begin
  select id into uid from auth.users where lower(email) = lower(p_email) limit 1;
  if uid is null then return 'Chưa có tài khoản với email này: khách cần đăng nhập Google một lần trước.'; end if;
  insert into public.entitlements (user_id, product_id, source, expires_at)
  values (uid, p_product, 'manual', case when p_days is null then null else now() + make_interval(days => p_days) end)
  on conflict (user_id, product_id) do update set expires_at = excluded.expires_at, source = 'manual';
  return 'OK';
end $$;
revoke all on function public.grant_access(text, text, integer) from public, anon, authenticated;
