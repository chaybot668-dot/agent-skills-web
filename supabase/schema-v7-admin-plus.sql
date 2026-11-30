-- Trang quản trị nâng cao: chỉnh giá/khuyến mãi, thống kê, danh sách khách và quyền, thu hồi quyền.
-- Chạy MỘT LẦN trong SQL Editor (sau schema-v6-admin.sql). An toàn khi chạy lại.
-- Mọi hàm đều kiểm tra is_admin() ở máy chủ; người không phải admin gọi sẽ bị từ chối.

-- 1) Admin được sửa bảng giá và khuyến mãi (offer)
grant update on public.offer to authenticated;
drop policy if exists "offer_admin" on public.offer;
create policy "offer_admin" on public.offer for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- 2) Thống kê tổng quan
create or replace function public.admin_stats() returns jsonb
language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  select jsonb_build_object(
    'revenue_total',  coalesce(sum(amount) filter (where status = 'PAID'), 0),
    'revenue_30d',    coalesce(sum(amount) filter (where status = 'PAID' and paid_at > now() - interval '30 days'), 0),
    'orders_paid',    count(*) filter (where status = 'PAID'),
    'orders_pending', count(*) filter (where status = 'PENDING' and created_at > now() - interval '1 day'),
    'orders_issue',   count(*) filter (where status in ('AMOUNT_MISMATCH', 'CREATE_FAILED')),
    'members_active', (select count(*) from public.entitlements where product_id = 'plan-all' and (expires_at is null or expires_at > now()))
  ) into r from public.orders;
  return r;
end $$;
revoke all on function public.admin_stats() from public, anon;
grant execute on function public.admin_stats() to authenticated;

-- 3) Danh sách quyền đã cấp kèm email khách
create or replace function public.admin_members()
returns table (id bigint, email text, product_id text, product_title text, source text, expires_at timestamptz, created_at timestamptz)
language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return query
    select e.id, u.email::text, e.product_id, coalesce(p.title_vi, e.product_id), e.source, e.expires_at, e.created_at
    from public.entitlements e
    join auth.users u on u.id = e.user_id
    left join public.products p on p.id = e.product_id
    order by e.created_at desc limit 500;
end $$;
revoke all on function public.admin_members() from public, anon;
grant execute on function public.admin_members() to authenticated;

-- 4) Thu hồi một quyền
create or replace function public.admin_revoke(p_id bigint) returns text
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  delete from public.entitlements where id = p_id;
  return 'OK';
end $$;
revoke all on function public.admin_revoke(bigint) from public, anon;
grant execute on function public.admin_revoke(bigint) to authenticated;
