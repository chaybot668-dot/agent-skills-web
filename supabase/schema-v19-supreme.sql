-- WISTONE CAPITAL: đăng ký Supreme Lounge, 3 gói: 1 năm (sp1), 3 năm (sp3), trọn đời (spl).
-- Chạy trong Supabase > SQL Editor SAU schema-v11 (diễn đàn) và v16 (mã giảm giá). An toàn khi chạy lại; KHÔNG xóa hay sửa dữ liệu cũ.
-- Giá VND = giá USD x tỷ giá, do MÁY CHỦ tính (hàm create-payment). Trình duyệt không gửi số tiền.
-- Quyền vào diễn đàn vẫn là quyền riêng 'plan-forum' (tách biệt gói thư viện); bảng supreme_members chỉ ghi nhớ khách đang ở gói nào để hiện đặc quyền.

-- 0) Quyền vào diễn đàn (đã có từ v11; nhắc lại để chắc chắn)
insert into public.products (id, title_vi, title_en, file_path, active, sort)
values ('plan-forum', 'Quyền Supreme', 'Supreme access', '-', false, -2)
on conflict (id) do nothing;

-- 1) Bảng giá và công tắc mở đăng ký (một dòng duy nhất)
create table if not exists public.supreme_offer (
  id         integer primary key default 1 check (id = 1),
  usd_sp1    integer not null default 368  check (usd_sp1 > 0),
  usd_sp3    integer not null default 568  check (usd_sp3 > 0),
  usd_spl    integer not null default 1268 check (usd_spl > 0),
  rate       integer not null default 26000 check (rate > 0),    -- VND cho 1 USD
  open       boolean not null default true,                      -- false: tạm đóng đăng ký (khách thấy "chưa mở")
  updated_at timestamptz not null default now()
);
insert into public.supreme_offer (id) values (1) on conflict (id) do nothing;
alter table public.supreme_offer enable row level security;
drop policy if exists "supreme_offer_read" on public.supreme_offer;
create policy "supreme_offer_read" on public.supreme_offer for select to anon, authenticated using (true);   -- bảng giá là thông tin công khai
drop policy if exists "supreme_offer_admin" on public.supreme_offer;
create policy "supreme_offer_admin" on public.supreme_offer for update to authenticated using (public.is_admin()) with check (public.is_admin());
grant select on public.supreme_offer to anon, authenticated;
grant update on public.supreme_offer to authenticated;
grant all on public.supreme_offer to service_role;

-- 2) Khách đang ở gói nào
create table if not exists public.supreme_members (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  plan       text not null check (plan in ('sp1', 'sp3', 'spl')),
  since      timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.supreme_members enable row level security;
drop policy if exists "supreme_members_own" on public.supreme_members;
create policy "supreme_members_own" on public.supreme_members for select to authenticated using (user_id = auth.uid() or public.is_admin());
grant select on public.supreme_members to authenticated;
grant all on public.supreme_members to service_role;

-- 3) Khách xem gói của mình và số ngày còn lại (chỉ đọc)
create or replace function public.my_supreme() returns jsonb
language sql stable security definer set search_path = public as $$
  select case when m.user_id is null and e.user_id is null then null else jsonb_build_object(
    'plan', m.plan,
    'since', m.since,
    'expires_at', e.expires_at,
    'lifetime', (e.user_id is not null and e.expires_at is null),
    'active', (e.user_id is not null and (e.expires_at is null or e.expires_at > now()))
  ) end
  from (select auth.uid() as uid) u
  left join public.supreme_members m on m.user_id = u.uid
  left join public.entitlements e on e.user_id = u.uid and e.product_id = 'plan-forum';
$$;
revoke all on function public.my_supreme() from public, anon;
grant execute on function public.my_supreme() to authenticated;

-- 4) Cấp gói BẰNG TAY (ví dụ khách trọn đời chuyển khoản trực tiếp). Chạy trong SQL Editor, không gọi được từ trình duyệt.
--    select public.grant_supreme('khach@gmail.com', 'spl');     -- 'sp1' | 'sp3' | 'spl'
create or replace function public.grant_supreme(p_email text, p_plan text) returns text
language plpgsql security definer set search_path = public, auth as $$
declare uid uuid; cur timestamptz; has_row boolean; newexp timestamptz; days integer; oldplan text; rk_old integer; rk_new integer;
begin
  if p_plan not in ('sp1', 'sp3', 'spl') then return 'Gói không hợp lệ: dùng sp1, sp3 hoặc spl.'; end if;
  select id into uid from auth.users where lower(email) = lower(p_email) limit 1;
  if uid is null then return 'Chưa có tài khoản với email này: khách cần đăng nhập Google một lần trước.'; end if;
  days := case p_plan when 'sp1' then 365 when 'sp3' then 1095 else null end;
  select expires_at, true into cur, has_row from public.entitlements where user_id = uid and product_id = 'plan-forum';
  if p_plan = 'spl' or (has_row and cur is null) then newexp := null;      -- trọn đời giữ trọn đời
  else newexp := greatest(coalesce(cur, now()), now()) + make_interval(days => days); end if;
  insert into public.entitlements (user_id, product_id, source, expires_at) values (uid, 'plan-forum', 'manual', newexp)
  on conflict (user_id, product_id) do update set expires_at = excluded.expires_at, source = 'manual';
  select plan into oldplan from public.supreme_members where user_id = uid;
  rk_old := case oldplan when 'spl' then 3 when 'sp3' then 2 when 'sp1' then 1 else 0 end;
  rk_new := case p_plan when 'spl' then 3 when 'sp3' then 2 else 1 end;
  insert into public.supreme_members (user_id, plan) values (uid, case when rk_new >= rk_old then p_plan else oldplan end)
  on conflict (user_id) do update set plan = case when rk_new >= rk_old then p_plan else public.supreme_members.plan end, updated_at = now();
  return 'OK';
end $$;
revoke all on function public.grant_supreme(text, text) from public, anon, authenticated;

-- Kiểm tra:
select * from public.supreme_offer;

-- Nếu bạn ĐÃ chạy bản cũ (giá trọn đời 3568), chạy dòng dưới để đổi giá trọn đời thành 1268 USD:
-- update public.supreme_offer set usd_spl = 1268, updated_at = now() where id = 1;
