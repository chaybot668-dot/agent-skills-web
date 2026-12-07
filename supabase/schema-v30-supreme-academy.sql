-- WISTONE CAPITAL v30: Supreme TẶNG KÈM Academy và BÙ TRỪ phần Academy còn lại khi nâng cấp lên Supreme.
-- Chạy MỘT LẦN trong Supabase SQL Editor, sau v29. Chạy lại nhiều lần vẫn an toàn.
--
-- 1) Tặng kèm: Supreme 1 năm -> Academy 1 năm, Supreme 3 năm -> Academy 3 năm, Supreme trọn đời -> Academy trọn đời.
-- 2) Bù trừ: khách đang có Academy còn hạn được trừ vào giá Supreme đúng GIÁ TRỊ CÒN LẠI theo từng ngày chưa dùng,
--    tính trên SỐ TIỀN THỰC TRẢ của từng đơn Academy (không phải giá niêm yết). Máy chủ tính, trình duyệt chỉ hiển thị.
--    Phần ngày đã được bù thành tiền sẽ không được cộng dồn lại vào Academy (tránh hưởng hai lần).

-- Cột ghi lại phần bù trừ trên từng đơn Supreme
alter table public.orders add column if not exists credit_amount integer not null default 0;   -- số tiền (VND) đã trừ
alter table public.orders add column if not exists credit_days numeric(10,4) not null default 0;   -- số ngày Academy đã quy đổi
alter table public.orders add column if not exists gift_ok boolean;   -- false = tặng Academy lỗi, cần xử lý tay
alter table public.orders add column if not exists credit_conflict boolean;   -- true = phần bù trừ đã dùng ở đơn khác, ADMIN xem lại
alter table public.orders add column if not exists sandbox boolean not null default false;   -- đơn PayPal THỬ NGHIỆM (tiền ảo): không quy ra tiền khi nâng cấp

create index if not exists orders_user_paid_idx on public.orders (user_id, status, paid_at);

-- Cấp Supreme BẰNG TAY: nay cũng tặng Academy tương ứng (cộng dồn, trọn đời giữ trọn đời). Không bù trừ khi cấp tay.
--    select public.grant_supreme('khach@gmail.com', 'spl');     -- 'sp1' | 'sp3' | 'spl'
create or replace function public.grant_supreme(p_email text, p_plan text) returns text
language plpgsql security definer set search_path = public, auth as $$
declare uid uuid; cur timestamptz; has_row boolean; newexp timestamptz; days integer; oldplan text; rk_old integer; rk_new integer;
        acur timestamptz; ahas boolean; aexp timestamptz;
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
  -- quà tặng Academy
  select expires_at, true into acur, ahas from public.entitlements where user_id = uid and product_id = 'plan-all';
  if p_plan = 'spl' or (ahas and acur is null) then aexp := null;
  else aexp := greatest(coalesce(acur, now()), now()) + make_interval(days => days); end if;
  insert into public.entitlements (user_id, product_id, source, expires_at) values (uid, 'plan-all', 'manual', aexp)
  on conflict (user_id, product_id) do update set expires_at = excluded.expires_at, source = 'manual';
  select plan into oldplan from public.supreme_members where user_id = uid;
  rk_old := case oldplan when 'spl' then 3 when 'sp3' then 2 when 'sp1' then 1 else 0 end;
  rk_new := case p_plan when 'spl' then 3 when 'sp3' then 2 else 1 end;
  insert into public.supreme_members (user_id, plan) values (uid, case when rk_new >= rk_old then p_plan else oldplan end)
  on conflict (user_id) do update set plan = case when rk_new >= rk_old then p_plan else public.supreme_members.plan end, updated_at = now();
  return 'OK';
end $$;
revoke all on function public.grant_supreme(text, text) from public, anon, authenticated;

-- Tặng bù Academy cho các thành viên Supreme ĐÃ MUA TRƯỚC khi có chính sách này (tùy chọn, chạy tay nếu Sếp muốn):
--   Supreme trọn đời -> Academy trọn đời; Supreme có hạn -> Academy ít nhất tới cùng ngày hết hạn Supreme.
-- insert into public.entitlements (user_id, product_id, source, expires_at)
--   select e.user_id, 'plan-all', 'manual', e.expires_at from public.entitlements e
--   where e.product_id = 'plan-forum' and (e.expires_at is null or e.expires_at > now())
-- on conflict (user_id, product_id) do update set source = 'manual',
--   expires_at = case when public.entitlements.expires_at is null or excluded.expires_at is null then null
--                     else greatest(public.entitlements.expires_at, excluded.expires_at) end;

-- Kiểm tra: 5 cột mới phải hiện ra
select column_name from information_schema.columns where table_schema = 'public' and table_name = 'orders' and column_name in ('credit_amount', 'credit_days', 'gift_ok', 'credit_conflict', 'sandbox');
