-- Hạng thành viên (Silver / Gold / Diamond) hiển thị trên trang tài khoản, theo độ dài gói đã mua.
-- Chạy MỘT LẦN trong SQL Editor (sau schema.sql và v3). An toàn khi chạy lại. Không cần deploy lại hàm thanh toán nào.

-- 1) Cột lưu hạng của gói thành viên: m3 = Silver, m6 = Gold, y1 = Diamond
alter table public.entitlements add column if not exists tier text;
alter table public.entitlements drop constraint if exists entitlements_tier_check;
alter table public.entitlements add constraint entitlements_tier_check check (tier is null or tier in ('m3', 'm6', 'y1'));

-- 2) Tự gán hạng mỗi khi gói thành viên được cấp hoặc gia hạn (payOS, PayPal hay cấp tay đều đi qua đây).
--    Quy tắc: lấy số ngày VỪA ĐƯỢC CỘNG (<=100 ngày: Silver, <=190 ngày: Gold, hơn: Diamond; gói không thời hạn: Diamond).
--    Đang còn hạn thì giữ hạng cao hơn (mua 12 tháng rồi gia hạn 3 tháng không bị tụt hạng). Hết hạn rồi mua lại thì tính lại từ đầu.
create or replace function public.entitlements_set_tier() returns trigger
language plpgsql as $$
declare
  old_active boolean := false;
  base timestamptz;
  d numeric;
  t text;
  rank_of constant jsonb := '{"m3":1,"m6":2,"y1":3}';
begin
  if new.product_id <> 'plan-all' then return new; end if;
  if tg_op = 'UPDATE' and new.expires_at is not distinct from old.expires_at then return new; end if;   -- không đổi thời hạn: giữ nguyên hạng (kể cả khi đang gán lại)
  if tg_op = 'UPDATE' then old_active := (old.expires_at is null or old.expires_at > now()); end if;
  if new.expires_at is null then
    t := 'y1';
  else
    base := case when tg_op = 'UPDATE' and old_active and old.expires_at is not null and coalesce(new.source, '') <> 'manual' then old.expires_at else now() end;
    d := extract(epoch from (new.expires_at - base)) / 86400.0;
    t := case when d <= 100 then 'm3' when d <= 190 then 'm6' else 'y1' end;
  end if;
  if tg_op = 'UPDATE' and old_active and old.tier is not null and coalesce(new.source, '') <> 'manual'
     and (rank_of ->> old.tier)::int >= (rank_of ->> t)::int then
    t := old.tier;
  end if;
  new.tier := t;
  return new;
end $$;

drop trigger if exists entitlements_set_tier on public.entitlements;
create trigger entitlements_set_tier before insert or update on public.entitlements
for each row execute function public.entitlements_set_tier();

-- 3) Gán hạng cho các gói ĐANG CÓ (ước lượng theo số ngày còn lại, vì trước đây chưa lưu hạng)
update public.entitlements
set tier = case
  when expires_at is null then 'y1'
  when expires_at - now() <= interval '100 days' then 'm3'
  when expires_at - now() <= interval '190 days' then 'm6'
  else 'y1' end
where product_id = 'plan-all' and tier is null;
