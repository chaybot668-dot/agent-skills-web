-- WISTONE CAPITAL: THỬ THÁCH ĐỌC TÀI LIỆU (Thử thách Tri thức) -> voucher giảm giá riêng cho từng tài khoản.
-- Chạy SAU schema-v16-vouchers.sql (cần bảng vouchers, orders.voucher_code). An toàn khi chạy lại.
-- Cách hoạt động:
--   * Mỗi tài liệu đọc hết (máy khách báo sau khi cuộn 65% và ở lại đủ lâu) được ghi 1 lần cho mỗi tài khoản.
--   * Chống gian lận ở MÁY CHỦ: mỗi lần tính cách nhau tối thiểu gap_secs giây, tối đa daily_cap tài liệu/ngày (giờ Việt Nam),
--     chỉ tính tài liệu có trong danh sách challenge_docs.
--   * Đạt t1_reads tài liệu: nhận mã giảm t1_amount cho đơn từ t1_min. Đạt t2_reads: nhận mã giảm t2_amount cho đơn từ t2_min.
--   * Mỗi tài khoản nhận mỗi cấp 1 mã RIÊNG; mã dùng được đúng 1 lần (max_uses = 1), hết hạn sau valid_days ngày.
--   * Giá cuối vẫn do hàm create-payment tính như mọi voucher khác (không đổi logic thanh toán).

create table if not exists public.challenge_settings (
  id          integer primary key default 1 check (id = 1),
  open        boolean not null default true,
  t1_reads    integer not null default 5       check (t1_reads > 0),
  t1_amount   integer not null default 100000  check (t1_amount > 0),
  t1_min      integer not null default 500000  check (t1_min >= 0),
  t2_reads    integer not null default 20      check (t2_reads > 0),
  t2_amount   integer not null default 500000  check (t2_amount > 0),
  t2_min      integer not null default 6800000 check (t2_min >= 0),
  valid_days  integer not null default 30      check (valid_days between 1 and 365),
  daily_cap   integer not null default 8       check (daily_cap between 1 and 100),
  gap_secs    integer not null default 60      check (gap_secs between 0 and 3600),
  updated_at  timestamptz not null default now(),
  constraint challenge_tiers_ok check (t2_reads > t1_reads)
);
insert into public.challenge_settings (id) values (1) on conflict (id) do nothing;
alter table public.challenge_settings enable row level security;
drop policy if exists "challenge_settings_read" on public.challenge_settings;
create policy "challenge_settings_read" on public.challenge_settings for select to anon, authenticated using (true);
drop policy if exists "challenge_settings_admin" on public.challenge_settings;
create policy "challenge_settings_admin" on public.challenge_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());
grant select on public.challenge_settings to anon, authenticated;
grant update on public.challenge_settings to authenticated;

-- Danh sách tài liệu được tính (khớp id trong landing/library.js). Thêm tài liệu mới: insert thêm id vào đây.
create table if not exists public.challenge_docs (id text primary key check (id ~ '^[a-z0-9-]{2,60}$'));
insert into public.challenge_docs (id) values ('quy-tac-cot-loi'),('phan-bo-von'),('dong-tien-dinh-ky'),('rui-ro-sut-giam'),('khi-khung-hoang'),('thi-truong-uptrend'),('thi-truong-downtrend'),('lai-kep'),('lam-phat-lai-suat'),('doc-bao-cao-tai-chinh'),('dinh-gia-co-ban'),('quy-chi-so-etf'),('tam-ly-dau-tu'),('nhan-dien-lua-dao'),('an-toan-tai-san-so'),('bat-dau-dau-tu'),('xstocks-okx'),('cung-va-cau'),('chi-phi-co-hoi'),('bong-bong-tai-san'),('rui-ro-va-loi-suat'),('thi-truong-hieu-qua'),('bay-dan-keynes'),('da-dang-hoa-enron'),('don-bay-ltcm'),('lai-suat-trai-phieu'),('thien-nga-den'),('huong-dan-okx'),('huong-dan-binance'),('nap-rut-chon-mang'),('lenh-va-phi') on conflict (id) do nothing;
alter table public.challenge_docs enable row level security;
drop policy if exists "challenge_docs_read" on public.challenge_docs;
create policy "challenge_docs_read" on public.challenge_docs for select to anon, authenticated using (true);
grant select on public.challenge_docs to anon, authenticated;

create table if not exists public.challenge_reads (
  user_id uuid not null references auth.users(id) on delete cascade,
  doc_id  text not null references public.challenge_docs(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (user_id, doc_id)
);
create index if not exists challenge_reads_user_at on public.challenge_reads (user_id, read_at desc);
alter table public.challenge_reads enable row level security;
drop policy if exists "challenge_reads_own" on public.challenge_reads;
create policy "challenge_reads_own" on public.challenge_reads for select to authenticated using (user_id = auth.uid() or public.is_admin());
grant select on public.challenge_reads to authenticated;

create table if not exists public.challenge_rewards (
  user_id    uuid not null references auth.users(id) on delete cascade,
  tier       integer not null check (tier in (1, 2)),
  code       text not null unique,
  amount     integer not null,
  min_amount integer not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  primary key (user_id, tier)
);
alter table public.challenge_rewards enable row level security;
drop policy if exists "challenge_rewards_own" on public.challenge_rewards;
create policy "challenge_rewards_own" on public.challenge_rewards for select to authenticated using (user_id = auth.uid() or public.is_admin());
grant select on public.challenge_rewards to authenticated;

create table if not exists public.challenge_meta (user_id uuid primary key references auth.users(id) on delete cascade, imported_at timestamptz);
alter table public.challenge_meta enable row level security;   -- chỉ hàm máy chủ dùng

-- Ghi 1 tài liệu đã đọc. Trả về: ok | dup | too_fast | daily_cap | bad_doc | closed | login
create or replace function public.challenge_read(p_doc text) returns text
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); s public.challenge_settings; last timestamptz; today int;
begin
  if uid is null then return 'login'; end if;
  select * into s from public.challenge_settings where id = 1;
  if not coalesce(s.open, false) then return 'closed'; end if;
  if not exists (select 1 from public.challenge_docs where id = p_doc) then return 'bad_doc'; end if;
  perform pg_advisory_xact_lock(hashtext('chread' || uid::text));
  if exists (select 1 from public.challenge_reads where user_id = uid and doc_id = p_doc) then return 'dup'; end if;
  select max(read_at) into last from public.challenge_reads where user_id = uid;
  if last is not null and last > now() - make_interval(secs => s.gap_secs) then return 'too_fast'; end if;
  select count(*) into today from public.challenge_reads where user_id = uid
    and (read_at at time zone 'Asia/Ho_Chi_Minh')::date = (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  if today >= s.daily_cap then return 'daily_cap'; end if;
  insert into public.challenge_reads (user_id, doc_id) values (uid, p_doc);
  return 'ok';
end $$;

-- Lần đầu đăng nhập: tính tối đa 3 tài liệu đã đọc lúc chưa có tài khoản (chỉ 1 lần mỗi tài khoản).
create or replace function public.challenge_import(p_docs text[]) returns integer
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); n int := 0; d text;
begin
  if uid is null or p_docs is null then return 0; end if;
  if not coalesce((select open from public.challenge_settings where id = 1), false) then return 0; end if;
  insert into public.challenge_meta (user_id, imported_at) values (uid, now()) on conflict (user_id) do nothing;
  if not found then return 0; end if;
  foreach d in array p_docs[1:10] loop
    exit when n >= 3;
    if exists (select 1 from public.challenge_docs where id = d) then
      insert into public.challenge_reads (user_id, doc_id) values (uid, d) on conflict do nothing;
      if found then n := n + 1; end if;
    end if;
  end loop;
  return n;
end $$;

-- Tình trạng thử thách của tôi
create or replace function public.challenge_me() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); s public.challenge_settings;
begin
  select * into s from public.challenge_settings where id = 1;
  return jsonb_build_object(
    'settings', jsonb_build_object('open', s.open, 't1_reads', s.t1_reads, 't1_amount', s.t1_amount, 't1_min', s.t1_min, 't2_reads', s.t2_reads, 't2_amount', s.t2_amount, 't2_min', s.t2_min, 'valid_days', s.valid_days, 'daily_cap', s.daily_cap),
    'login', uid is not null,
    'reads', case when uid is null then '[]'::jsonb else coalesce((select jsonb_agg(doc_id order by read_at) from public.challenge_reads where user_id = uid), '[]'::jsonb) end,
    'today', case when uid is null then 0 else (select count(*) from public.challenge_reads where user_id = uid and (read_at at time zone 'Asia/Ho_Chi_Minh')::date = (now() at time zone 'Asia/Ho_Chi_Minh')::date) end,
    'rewards', case when uid is null then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object('tier', r.tier, 'code', r.code, 'amount', r.amount, 'min_amount', r.min_amount, 'expires_at', r.expires_at,
        'used', exists (select 1 from public.orders o where o.voucher_code = r.code and o.status = 'PAID')) order by r.tier) from public.challenge_rewards r where r.user_id = uid), '[]'::jsonb) end);
end $$;

-- Nhận voucher của một cấp. Trả về {ok, code, ...} hoặc {ok:false, reason: login|closed|not_yet|bad_tier}
create or replace function public.challenge_claim(p_tier integer) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); s public.challenge_settings; n int; need int; amt int; mn int; c text; r public.challenge_rewards; tries int := 0;
begin
  if uid is null then return jsonb_build_object('ok', false, 'reason', 'login'); end if;
  if p_tier not in (1, 2) then return jsonb_build_object('ok', false, 'reason', 'bad_tier'); end if;
  perform pg_advisory_xact_lock(hashtext('chclaim' || uid::text));
  select * into r from public.challenge_rewards where user_id = uid and tier = p_tier;
  if found then return jsonb_build_object('ok', true, 'code', r.code, 'amount', r.amount, 'min_amount', r.min_amount, 'expires_at', r.expires_at, 'again', true); end if;
  select * into s from public.challenge_settings where id = 1;
  if not coalesce(s.open, false) then return jsonb_build_object('ok', false, 'reason', 'closed'); end if;
  need := case p_tier when 1 then s.t1_reads else s.t2_reads end;
  amt  := case p_tier when 1 then s.t1_amount else s.t2_amount end;
  mn   := case p_tier when 1 then s.t1_min else s.t2_min end;
  select count(*) into n from public.challenge_reads where user_id = uid;
  if n < need then return jsonb_build_object('ok', false, 'reason', 'not_yet', 'have', n, 'need', need); end if;
  loop
    tries := tries + 1;
    c := 'DOC' || (amt / 1000)::text || '-' || substr(translate(upper(encode(decode(md5(random()::text || clock_timestamp()::text || uid::text), 'hex'), 'base64')), '+/=0O1IL', ''), 1, 7);
    exit when not exists (select 1 from public.vouchers where code = c) or tries > 5;
  end loop;
  insert into public.vouchers (code, kind, value, max_uses, per_user, min_amount, plans, expires_at, active, note)
  values (c, 'amount', amt, 1, 1, mn, '{m3,m6,y1,sp1,sp3,spl}', now() + make_interval(days => s.valid_days), true,
          'Thử thách đọc · cấp ' || p_tier || ' · user ' || uid::text);
  insert into public.challenge_rewards (user_id, tier, code, amount, min_amount, expires_at)
  values (uid, p_tier, c, amt, mn, now() + make_interval(days => s.valid_days)) returning * into r;
  return jsonb_build_object('ok', true, 'code', r.code, 'amount', r.amount, 'min_amount', r.min_amount, 'expires_at', r.expires_at, 'again', false);
end $$;

-- Quản trị: thống kê nhanh
create or replace function public.challenge_admin_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return jsonb_build_object(
    'players', (select count(distinct user_id) from public.challenge_reads),
    'reads', (select count(*) from public.challenge_reads),
    'claimed1', (select count(*) from public.challenge_rewards where tier = 1),
    'claimed2', (select count(*) from public.challenge_rewards where tier = 2),
    'used', (select count(*) from public.challenge_rewards r where exists (select 1 from public.orders o where o.voucher_code = r.code and o.status = 'PAID')),
    'discount_paid', (select coalesce(sum(o.discount), 0) from public.orders o join public.challenge_rewards r on r.code = o.voucher_code where o.status = 'PAID'));
end $$;

revoke all on function public.challenge_read(text), public.challenge_import(text[]), public.challenge_claim(integer), public.challenge_admin_stats() from public, anon;
grant execute on function public.challenge_read(text), public.challenge_import(text[]), public.challenge_claim(integer), public.challenge_admin_stats() to authenticated;
grant execute on function public.challenge_me() to anon, authenticated;
