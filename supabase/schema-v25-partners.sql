-- WISTONE CAPITAL · v25: CHƯƠNG TRÌNH ĐỐI TÁC (hoa hồng giới thiệu MỘT CẤP, tự động ghi nhận, có bước rà soát, khấu trừ thuế, chi trả)
-- Chạy trong Supabase > SQL Editor, SAU các tệp trước. Chạy lại nhiều lần vẫn an toàn.
--
-- Quy trình:
--   1. Khách mở link ?ref=MA rồi đăng nhập  → gắn khách với đối tác (chỉ khách CHƯA từng trả tiền, không tự giới thiệu chính mình)
--      hoặc khách nhập mã giảm giá trùng mã đối tác khi thanh toán.
--   2. Đơn chuyển sang PAID                   → máy chủ tự tạo dòng hoa hồng (trạng thái holding), chụp lại tỷ lệ theo bậc lúc đó.
--   3. Sau hold_days ngày                      → chuyển sang review (chờ ADMIN rà soát). Hệ thống tự đối chiếu lại đơn và gắn cờ bất thường.
--   4. ADMIN duyệt / loại từng dòng          → approved / rejected.
--   5. ADMIN tạo kỳ chi trả (theo tháng)       → gộp các dòng approved của mỗi đối tác; tổng ≥ min_payout và có tài khoản ngân hàng thì lập phiếu chi:
--        thuế TNCN = tax_rate% nếu tổng lần chi ≥ tax_threshold (khấu trừ tại nguồn), thực nhận = tổng − thuế.
--   6. ADMIN chuyển khoản rồi bấm "Đã chi"    → phiếu chi paid, các dòng hoa hồng paid.
--   Đơn bị hủy/hoàn (rời trạng thái PAID) trước khi chi → dòng hoa hồng tự chuyển void.
-- Không có hoa hồng nhiều tầng (đối tác tuyển đối tác) để tránh mô hình bán hàng đa cấp.

-- 0) Cài đặt (một dòng)
create table if not exists public.partner_settings (
  id              integer primary key default 1 check (id = 1),
  tiers           jsonb   not null default '[{"min":0,"pct":10},{"min":5,"pct":15},{"min":15,"pct":20},{"min":40,"pct":25},{"min":100,"pct":30}]',
  hold_days       integer not null default 7   check (hold_days between 0 and 60),
  attribution_days integer not null default 90 check (attribution_days between 1 and 365),
  min_payout      integer not null default 500000  check (min_payout >= 0),
  tax_threshold   integer not null default 2000000 check (tax_threshold >= 0),
  tax_rate        numeric not null default 10      check (tax_rate between 0 and 50),
  open            boolean not null default true,
  updated_at      timestamptz not null default now()
);
insert into public.partner_settings (id) values (1) on conflict (id) do nothing;
alter table public.partner_settings enable row level security;
grant select on public.partner_settings to anon, authenticated;
grant update on public.partner_settings to authenticated;
drop policy if exists "ps_read" on public.partner_settings;
create policy "ps_read" on public.partner_settings for select using (true);
drop policy if exists "ps_admin" on public.partner_settings;
create policy "ps_admin" on public.partner_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- 1) Đối tác
create table if not exists public.partners (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  code         text not null unique check (code ~ '^[A-Z0-9]{4,20}$'),
  status       text not null default 'pending' check (status in ('pending','approved','suspended','rejected')),
  full_name    text not null check (char_length(full_name) between 2 and 80),
  phone        text not null default '' check (char_length(phone) <= 30),
  channel      text not null default '' check (char_length(channel) <= 60),
  audience     text not null default '' check (char_length(audience) <= 600),
  bank_name    text not null default '' check (char_length(bank_name) <= 80),
  bank_account text not null default '' check (char_length(bank_account) <= 40),
  bank_holder  text not null default '' check (char_length(bank_holder) <= 80),
  tax_id       text not null default '' check (char_length(tax_id) <= 20),   -- MST cá nhân hoặc CCCD (để lập chứng từ khấu trừ)
  admin_note   text not null default '',
  created_at   timestamptz not null default now(),
  approved_at  timestamptz
);
alter table public.partners enable row level security;
grant select on public.partners to authenticated;
grant all on public.partners to service_role;
drop policy if exists "partners_own" on public.partners;
create policy "partners_own" on public.partners for select to authenticated using (user_id = auth.uid() or public.is_admin());

-- 2) Khách được gắn với đối tác
create table if not exists public.partner_links (
  buyer_id   uuid primary key references auth.users(id) on delete cascade,
  partner_id uuid not null references public.partners(user_id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists partner_links_partner_idx on public.partner_links (partner_id);
alter table public.partner_links enable row level security;
revoke all on public.partner_links from anon, authenticated;

-- 3) Lượt bấm link (chỉ thống kê)
create table if not exists public.partner_clicks (
  code text not null, day date not null default (now() at time zone 'Asia/Ho_Chi_Minh')::date, n integer not null default 0,
  primary key (code, day)
);
alter table public.partner_clicks enable row level security;
revoke all on public.partner_clicks from anon, authenticated;

-- 4) Hoa hồng
create table if not exists public.partner_commissions (
  id          bigint generated always as identity primary key,
  partner_id  uuid not null references public.partners(user_id) on delete cascade,
  order_id    bigint not null unique references public.orders(id) on delete cascade,
  order_code  bigint not null,
  buyer_id    uuid not null,
  buyer_hint  text not null default '',          -- email đã che (vd: ng***@gmail.com)
  item        text not null,
  currency    text not null default 'VND',
  order_amount integer not null,                 -- số tiền khách trả theo đơn (VND hoặc USD)
  base_vnd    integer not null,                  -- quy ra VND để tính hoa hồng
  tier_index  integer not null,
  rate_pct    numeric not null,
  amount_vnd  integer not null,
  source      text not null check (source in ('link','code')),
  status      text not null default 'holding' check (status in ('holding','review','approved','rejected','paid','void')),
  flags       text[] not null default '{}',
  hold_until  timestamptz not null,
  review_note text not null default '',
  reviewed_at timestamptz,
  payout_id   bigint,
  created_at  timestamptz not null default now()
);
create index if not exists pc_partner_idx on public.partner_commissions (partner_id, status);
alter table public.partner_commissions enable row level security;
revoke all on public.partner_commissions from anon, authenticated;

-- 5) Phiếu chi
create table if not exists public.partner_payouts (
  id           bigint generated always as identity primary key,
  partner_id   uuid not null references public.partners(user_id) on delete cascade,
  period       text not null check (period ~ '^\d{4}-\d{2}$'),
  gross        integer not null,
  tax          integer not null,
  net          integer not null,
  n_items      integer not null,
  status       text not null default 'ready' check (status in ('ready','paid','cancelled')),
  bank_name    text not null, bank_account text not null, bank_holder text not null, tax_id text not null default '',
  transfer_ref text not null default '',
  paid_at      timestamptz,
  created_at   timestamptz not null default now()
);
create index if not exists pp_partner_idx on public.partner_payouts (partner_id, status);
alter table public.partner_payouts enable row level security;
revoke all on public.partner_payouts from anon, authenticated;

-- ===== Hàm tiện ích =====
create or replace function public.partner_mask_email(e text) returns text language sql immutable as $$
  select case when e is null or position('@' in e) = 0 then '***'
    else left(split_part(e, '@', 1), 2) || '***@' || split_part(e, '@', 2) end;
$$;

create or replace function public.partner_tier(p_count integer, out idx integer, out pct numeric)
language plpgsql stable set search_path = public as $$
declare t jsonb; i integer := 0; el jsonb;
begin
  select tiers into t from public.partner_settings where id = 1;
  idx := 0; pct := 10;
  for el in select * from jsonb_array_elements(t) loop
    if p_count >= (el ->> 'min')::int then idx := i; pct := (el ->> 'pct')::numeric; end if;
    i := i + 1;
  end loop;
end $$;

-- ===== Khách: ghi nhận lượt bấm, gắn với đối tác =====
create or replace function public.partner_click(p_code text) returns void
language plpgsql security definer set search_path = public as $$
declare c text := upper(btrim(coalesce(p_code, '')));
begin
  if c !~ '^[A-Z0-9]{4,20}$' then return; end if;
  if not exists (select 1 from public.partners where code = c and status = 'approved') then return; end if;
  insert into public.partner_clicks (code, n) values (c, 1)
    on conflict (code, day) do update set n = public.partner_clicks.n + 1 where public.partner_clicks.n < 100000;
end $$;
revoke all on function public.partner_click(text) from public;
grant execute on function public.partner_click(text) to anon, authenticated;

create or replace function public.partner_claim(p_code text) returns text
language plpgsql security definer set search_path = public, auth as $$
declare c text := upper(btrim(coalesce(p_code, ''))); pid uuid; me uuid := auth.uid();
begin
  if me is null then return 'login'; end if;
  select user_id into pid from public.partners where code = c and status = 'approved';
  if pid is null then return 'no_partner'; end if;
  if pid = me then return 'self'; end if;
  if exists (select 1 from public.partner_links where buyer_id = me) then return 'already'; end if;
  if exists (select 1 from public.partners where user_id = me and status = 'approved') then return 'is_partner'; end if;
  if exists (select 1 from public.orders where user_id = me and status = 'PAID') then return 'existing_customer'; end if;
  insert into public.partner_links (buyer_id, partner_id) values (me, pid) on conflict do nothing;
  return 'ok';
end $$;
revoke all on function public.partner_claim(text) from public, anon;
grant execute on function public.partner_claim(text) to authenticated;

-- ===== Tự tạo hoa hồng khi đơn thành PAID; tự hủy khi đơn rời PAID =====
create or replace function public.partner_on_order() returns trigger
language plpgsql security definer set search_path = public, auth as $$
declare s record; pid uuid; src text; cnt integer; t record; base integer; rate integer; fl text[] := '{}';
        pemail text; bemail text; bcreated timestamptz;
begin
  -- đơn rời trạng thái PAID: hủy hoa hồng chưa chi
  if tg_op = 'UPDATE' and old.status = 'PAID' and new.status <> 'PAID' then
    update public.partner_commissions set status = 'void', review_note = 'Đơn không còn ở trạng thái PAID (' || new.status || ')'
      where order_id = new.id and status in ('holding','review','approved') and payout_id is null;
    return new;
  end if;
  if new.status <> 'PAID' or (tg_op = 'UPDATE' and old.status = 'PAID') then return new; end if;
  if exists (select 1 from public.partner_commissions where order_id = new.id) then return new; end if;
  select * into s from public.partner_settings where id = 1;

  -- nguồn 1: mã giảm giá trùng mã đối tác; nguồn 2: khách đã được gắn qua link (trong attribution_days)
  if new.voucher_code is not null then
    select user_id into pid from public.partners where code = upper(new.voucher_code) and status = 'approved';
    if pid is not null then src := 'code'; end if;
  end if;
  if pid is null then
    select l.partner_id into pid from public.partner_links l join public.partners p on p.user_id = l.partner_id and p.status = 'approved'
      where l.buyer_id = new.user_id and l.created_at > now() - make_interval(days => s.attribution_days);
    if pid is not null then src := 'link'; end if;
  end if;
  if pid is null or pid = new.user_id then return new; end if;

  -- quy đổi và tính bậc (theo số đơn hợp lệ trước đó)
  if coalesce(new.currency, 'VND') = 'USD' then
    select coalesce((select so.rate from public.supreme_offer so where so.id = 1), 26000) into rate;
    base := round(new.amount::numeric * rate)::int; fl := array_append(fl, 'usd_converted');
  else base := new.amount; end if;
  select count(*) into cnt from public.partner_commissions where partner_id = pid and status not in ('rejected','void');
  select * into t from public.partner_tier(cnt);

  -- cờ rà soát
  select email into pemail from auth.users where id = pid;
  select email, created_at into bemail, bcreated from auth.users where id = new.user_id;
  if bemail is not null and pemail is not null and split_part(lower(bemail), '@', 1) = split_part(lower(pemail), '@', 1) then fl := array_append(fl, 'similar_email'); end if;
  if bcreated is not null and new.paid_at is not null and new.paid_at - bcreated < interval '15 minutes' then fl := array_append(fl, 'new_account'); end if;
  if exists (select 1 from public.partner_commissions where buyer_id = new.user_id and partner_id = pid) then fl := array_append(fl, 'repeat_buyer'); end if;
  if base >= 20000000 then fl := array_append(fl, 'large_order'); end if;
  if coalesce(nullif(new.payos_ref, ''), nullif(new.provider_ref, '')) is null then fl := array_append(fl, 'no_gateway_ref'); end if;

  insert into public.partner_commissions (partner_id, order_id, order_code, buyer_id, buyer_hint, item, currency, order_amount, base_vnd, tier_index, rate_pct, amount_vnd, source, flags, hold_until)
  values (pid, new.id, new.order_code, new.user_id, public.partner_mask_email(bemail), new.item, coalesce(new.currency, 'VND'), new.amount, base,
          t.idx, t.pct, floor(base * t.pct / 100)::int, src, fl, now() + make_interval(days => s.hold_days));
  return new;
exception when others then
  raise warning 'partner_on_order: %', sqlerrm;   -- không bao giờ làm hỏng việc ghi nhận thanh toán
  return new;
end $$;
drop trigger if exists partner_on_order_upd on public.orders;
create trigger partner_on_order_upd after update of status on public.orders for each row execute function public.partner_on_order();
drop trigger if exists partner_on_order_ins on public.orders;
create trigger partner_on_order_ins after insert on public.orders for each row when (new.status = 'PAID') execute function public.partner_on_order();

-- chuyển các dòng hết thời gian giữ sang chờ rà soát, đồng thời đối chiếu lại đơn
create or replace function public.partner_release() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  update public.partner_commissions c set status = 'void', review_note = 'Đơn không còn PAID khi rà soát'
    from public.orders o where o.id = c.order_id and c.status in ('holding','review','approved') and c.payout_id is null and o.status <> 'PAID';
  update public.partner_commissions c set flags = array_append(c.flags, 'amount_changed')
    from public.orders o where o.id = c.order_id and c.status in ('holding','review') and o.amount <> c.order_amount and not ('amount_changed' = any(c.flags));
  update public.partner_commissions set status = 'review' where status = 'holding' and hold_until <= now();
  get diagnostics n = row_count; return n;
end $$;
revoke all on function public.partner_release() from public, anon, authenticated;

-- ===== Đối tác: đăng ký, cập nhật ngân hàng, xem bảng điều khiển =====
create or replace function public.partner_apply(p_name text, p_phone text, p_channel text, p_audience text, p_code text) returns text
language plpgsql security definer set search_path = public, auth as $$
declare me uuid := auth.uid(); c text; cur record; base text;
begin
  if me is null then return 'login'; end if;
  if not (select open from public.partner_settings where id = 1) then return 'closed'; end if;
  select * into cur from public.partners where user_id = me;
  if found and cur.status in ('approved','suspended') then return cur.status; end if;
  c := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  if c = '' then
    base := upper(regexp_replace(translate(lower(coalesce(p_name, '')), 'àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ', 'aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyyd'), '[^a-z0-9]', '', 'g'));
    c := left(base, 10) || lpad((floor(random() * 1000))::int::text, 3, '0');
  end if;
  if c !~ '^[A-Z0-9]{4,20}$' then return 'bad_code'; end if;
  if c ~ '(ADMIN|WISTONE|SUPREME)' then return 'bad_code'; end if;
  if exists (select 1 from public.partners where code = c and user_id <> me) or exists (select 1 from public.vouchers where code = c) then return 'code_taken'; end if;
  insert into public.partners (user_id, code, status, full_name, phone, channel, audience)
    values (me, c, 'pending', left(btrim(p_name), 80), left(btrim(coalesce(p_phone, '')), 30), left(btrim(coalesce(p_channel, '')), 60), left(btrim(coalesce(p_audience, '')), 600))
  on conflict (user_id) do update set code = excluded.code, status = 'pending', full_name = excluded.full_name, phone = excluded.phone, channel = excluded.channel, audience = excluded.audience;
  return 'ok';
exception when check_violation then return 'bad_input';
end $$;
revoke all on function public.partner_apply(text, text, text, text, text) from public, anon;
grant execute on function public.partner_apply(text, text, text, text, text) to authenticated;

create or replace function public.partner_save_bank(p_bank text, p_account text, p_holder text, p_tax_id text) returns text
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return 'login'; end if;
  update public.partners set bank_name = left(btrim(coalesce(p_bank, '')), 80), bank_account = left(regexp_replace(coalesce(p_account, ''), '\s', '', 'g'), 40),
    bank_holder = left(upper(btrim(coalesce(p_holder, ''))), 80), tax_id = left(btrim(coalesce(p_tax_id, '')), 20)
    where user_id = auth.uid();
  return case when found then 'ok' else 'not_partner' end;
end $$;
revoke all on function public.partner_save_bank(text, text, text, text) from public, anon;
grant execute on function public.partner_save_bank(text, text, text, text) to authenticated;

create or replace function public.partner_me() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); p record; cnt integer; t record; res jsonb;
begin
  if me is null then return null; end if;
  perform public.partner_release();
  select * into p from public.partners where user_id = me;
  if not found then return jsonb_build_object('status', 'none', 'settings', (select to_jsonb(s) - 'id' from public.partner_settings s where id = 1)); end if;
  select count(*) into cnt from public.partner_commissions where partner_id = me and status not in ('rejected','void');
  select * into t from public.partner_tier(cnt);
  res := jsonb_build_object(
    'status', p.status, 'code', p.code, 'full_name', p.full_name, 'bank_name', p.bank_name, 'bank_account', p.bank_account, 'bank_holder', p.bank_holder, 'tax_id', p.tax_id,
    'settings', (select to_jsonb(s) - 'id' from public.partner_settings s where id = 1),
    'orders', cnt, 'tier', t.idx, 'pct', t.pct,
    'clicks', coalesce((select sum(n) from public.partner_clicks where code = p.code), 0),
    'signups', (select count(*) from public.partner_links where partner_id = me),
    'holding', coalesce((select sum(amount_vnd) from public.partner_commissions where partner_id = me and status in ('holding','review')), 0),
    'approved', coalesce((select sum(amount_vnd) from public.partner_commissions where partner_id = me and status = 'approved'), 0),
    'paid_net', coalesce((select sum(net) from public.partner_payouts where partner_id = me and status = 'paid'), 0),
    'recent', coalesce((select jsonb_agg(x order by x.created_at desc) from (select created_at, item, buyer_hint, base_vnd, rate_pct, amount_vnd, status, source
                         from public.partner_commissions where partner_id = me order by created_at desc limit 30) x), '[]'),
    'payouts', coalesce((select jsonb_agg(y order by y.created_at desc) from (select id, period, gross, tax, net, status, transfer_ref, receipt_path, paid_at, created_at
                         from public.partner_payouts where partner_id = me and status <> 'cancelled' order by created_at desc limit 24) y), '[]'));
  return res;
end $$;
revoke all on function public.partner_me() from public, anon;
grant execute on function public.partner_me() to authenticated;

-- ===== ADMIN: duyệt đối tác, rà soát hoa hồng, lập và chi phiếu =====
create or replace function public.partner_admin_data() returns jsonb
language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  perform public.partner_release();
  return jsonb_build_object(
    'settings', (select to_jsonb(s) from public.partner_settings s where id = 1),
    'partners', coalesce((select jsonb_agg(z order by z.status = 'pending' desc, z.created_at desc) from (
        select p.*, u.email,
          (select count(*) from public.partner_commissions c where c.partner_id = p.user_id and c.status not in ('rejected','void')) as orders,
          (select coalesce(sum(n), 0) from public.partner_clicks k where k.code = p.code) as clicks,
          (select count(*) from public.partner_links l where l.partner_id = p.user_id) as signups,
          (select coalesce(sum(amount_vnd), 0) from public.partner_commissions c where c.partner_id = p.user_id and c.status = 'approved' and c.payout_id is null) as unpaid
        from public.partners p join auth.users u on u.id = p.user_id) z), '[]'),
    'commissions', coalesce((select jsonb_agg(c order by c.created_at desc) from (
        select c.*, p.code, p.full_name, o.status as order_status, o.amount as order_amount_now, o.paid_at, o.provider, coalesce(o.payos_ref, o.provider_ref) as gateway_ref, o.voucher_code
        from public.partner_commissions c join public.partners p on p.user_id = c.partner_id left join public.orders o on o.id = c.order_id
        where c.created_at > now() - interval '400 days' order by c.created_at desc limit 1000) c), '[]'),
    'payouts', coalesce((select jsonb_agg(y order by y.created_at desc) from (
        select y.*, p.code, p.full_name from public.partner_payouts y join public.partners p on p.user_id = y.partner_id
        where y.created_at > now() - interval '400 days' order by y.created_at desc limit 500) y), '[]'));
end $$;
revoke all on function public.partner_admin_data() from public, anon;
grant execute on function public.partner_admin_data() to authenticated;

create or replace function public.partner_admin_set(p_user uuid, p_status text, p_note text default null, p_discount integer default 0) returns text
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if p_status not in ('approved','suspended','rejected','pending') then return 'bad_status'; end if;
  update public.partners set status = p_status, admin_note = coalesce(p_note, admin_note),
         approved_at = case when p_status = 'approved' then coalesce(approved_at, now()) else approved_at end
    where user_id = p_user returning code into c;
  if c is null then return 'not_found'; end if;
  -- cấp mã giảm giá riêng trùng mã đối tác (tùy chọn): khách nhập mã này cũng được tính cho đối tác
  if p_status = 'approved' and coalesce(p_discount, 0) between 1 and 50 then
    insert into public.vouchers (code, kind, value, per_user, note) values (c, 'percent', p_discount, 1, 'Mã đối tác ' || c)
      on conflict (code) do update set value = excluded.value, active = true;
  end if;
  if p_status in ('suspended','rejected') then update public.vouchers set active = false where code = c and note like 'Mã đối tác%'; end if;
  return 'ok';
end $$;
revoke all on function public.partner_admin_set(uuid, text, text, integer) from public, anon;
grant execute on function public.partner_admin_set(uuid, text, text, integer) to authenticated;

create or replace function public.partner_admin_review(p_ids bigint[], p_ok boolean, p_note text default '') returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  update public.partner_commissions c set status = case when p_ok then 'approved' else 'rejected' end, review_note = coalesce(p_note, ''), reviewed_at = now()
    where c.id = any(p_ids) and c.status in ('review','holding') and c.payout_id is null
      and (not p_ok or exists (select 1 from public.orders o where o.id = c.order_id and o.status = 'PAID'));   -- chỉ duyệt khi đơn vẫn PAID
  get diagnostics n = row_count; return n;
end $$;
revoke all on function public.partner_admin_review(bigint[], boolean, text) from public, anon;
grant execute on function public.partner_admin_review(bigint[], boolean, text) to authenticated;

-- Lập phiếu chi cho kỳ (YYYY-MM): gộp các dòng đã duyệt, khấu trừ thuế TNCN theo cài đặt
create or replace function public.partner_admin_build(p_period text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s record; r record; g integer; tx integer; pid bigint; made integer := 0; skipped integer := 0;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if p_period !~ '^\d{4}-\d{2}$' then raise exception 'bad_period'; end if;
  select * into s from public.partner_settings where id = 1;
  for r in select p.*, sum(c.amount_vnd)::int as total, count(*)::int as k
           from public.partner_commissions c join public.partners p on p.user_id = c.partner_id
           where c.status = 'approved' and c.payout_id is null group by p.user_id loop
    g := r.total;
    if g < s.min_payout or r.bank_account = '' or r.bank_holder = '' or r.status <> 'approved' then skipped := skipped + 1; continue; end if;
    tx := case when g >= s.tax_threshold then round(g * s.tax_rate / 100)::int else 0 end;
    insert into public.partner_payouts (partner_id, period, gross, tax, net, n_items, bank_name, bank_account, bank_holder, tax_id)
      values (r.user_id, p_period, g, tx, g - tx, r.k, r.bank_name, r.bank_account, r.bank_holder, r.tax_id) returning id into pid;
    update public.partner_commissions set payout_id = pid where partner_id = r.user_id and status = 'approved' and payout_id is null;
    made := made + 1;
  end loop;
  return jsonb_build_object('made', made, 'skipped', skipped);
end $$;
revoke all on function public.partner_admin_build(text) from public, anon;
grant execute on function public.partner_admin_build(text) to authenticated;

create or replace function public.partner_admin_pay(p_id bigint, p_ref text) returns text
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if char_length(btrim(coalesce(p_ref, ''))) < 3 then return 'need_ref'; end if;
  update public.partner_payouts set status = 'paid', transfer_ref = left(btrim(p_ref), 80), paid_at = now() where id = p_id and status = 'ready';
  if not found then return 'not_ready'; end if;
  update public.partner_commissions set status = 'paid' where payout_id = p_id;
  return 'ok';
end $$;
revoke all on function public.partner_admin_pay(bigint, text) from public, anon;
grant execute on function public.partner_admin_pay(bigint, text) to authenticated;

create or replace function public.partner_admin_cancel(p_id bigint) returns text
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  update public.partner_payouts set status = 'cancelled' where id = p_id and status = 'ready';
  if not found then return 'not_ready'; end if;
  update public.partner_commissions set payout_id = null where payout_id = p_id;
  return 'ok';
end $$;
revoke all on function public.partner_admin_cancel(bigint) from public, anon;
grant execute on function public.partner_admin_cancel(bigint) to authenticated;


-- ===== Ảnh bill chuyển khoản (kho riêng tư: chỉ ADMIN và đúng đối tác đó xem được) =====
alter table public.partner_payouts add column if not exists receipt_path text;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('partner-receipts', 'partner-receipts', false, 5242880, array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "receipts_admin_all" on storage.objects;
create policy "receipts_admin_all" on storage.objects for all to authenticated
  using (bucket_id = 'partner-receipts' and public.is_admin()) with check (bucket_id = 'partner-receipts' and public.is_admin());
drop policy if exists "receipts_partner_read" on storage.objects;
create policy "receipts_partner_read" on storage.objects for select to authenticated
  using (bucket_id = 'partner-receipts' and (storage.foldername(name))[1] = auth.uid()::text);

create or replace function public.partner_admin_receipt(p_id bigint, p_path text) returns text
language plpgsql security definer set search_path = public as $$
declare pid uuid;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  select partner_id into pid from public.partner_payouts where id = p_id and status in ('ready','paid');
  if pid is null then return 'not_found'; end if;
  if p_path is not null and split_part(p_path, '/', 1) <> pid::text then return 'bad_path'; end if;   -- ảnh phải nằm trong thư mục của đúng đối tác
  update public.partner_payouts set receipt_path = p_path where id = p_id;
  return 'ok';
end $$;
revoke all on function public.partner_admin_receipt(bigint, text) from public, anon;
grant execute on function public.partner_admin_receipt(bigint, text) to authenticated;

-- Kiểm tra
select (select count(*) from public.partners) as partners, (select tiers from public.partner_settings where id = 1) as tiers;
