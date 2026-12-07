-- v27 PHẦN 1/3: bảng câu hỏi, lượt làm bài và các hàm. Chạy trước. Chạy lại vẫn an toàn.
-- Chạy SAU schema-v26-challenge.sql. An toàn khi chạy lại (câu hỏi được cập nhật theo nội dung, không nhân bản).
-- Cách hoạt động:
--   * Tài liệu CHỈ được tính hoàn thành khi người học làm bài trắc nghiệm và đúng >= quiz_pass % (mặc định 95%).
--   * Mỗi lần làm là 1 đề MỚI: máy chủ bốc ngẫu nhiên quiz_n câu (mặc định 5) từ ngân hàng của tài liệu đó
--     và xáo trộn thứ tự phương án. Đáp án KHÔNG bao giờ gửi về máy khách, kể cả sau khi nộp.
--   * Trượt: chờ quiz_cooldown giây (mặc định 60) rồi làm đề mới. Mở đề mới thì đề cũ chưa nộp bị huỷ.
--   * Nộp quá nhanh (< quiz_min_secs giây) bị từ chối; mỗi đề sống 20 phút; tối đa quiz_daily lượt làm/ngày.
--   * Hàm challenge_read cũ (đọc là tính) bị khoá; challenge_import (tính tài liệu đọc lúc chưa đăng nhập) bị tắt.
-- Thêm câu hỏi: insert into public.quiz_questions (doc_id, q, opts) values ('id-tai-lieu', 'Câu hỏi?', array['ĐÚNG','sai 1','sai 2','sai 3']);

alter table public.challenge_settings add column if not exists quiz_n        integer not null default 5   check (quiz_n between 1 and 20);
alter table public.challenge_settings add column if not exists quiz_pass     integer not null default 95  check (quiz_pass between 50 and 100);
alter table public.challenge_settings add column if not exists quiz_cooldown integer not null default 60  check (quiz_cooldown between 0 and 3600);
alter table public.challenge_settings add column if not exists quiz_min_secs integer not null default 10  check (quiz_min_secs between 0 and 600);
alter table public.challenge_settings add column if not exists quiz_daily    integer not null default 60  check (quiz_daily between 1 and 500);

create table if not exists public.quiz_questions (
  id      bigint generated always as identity primary key,
  doc_id  text not null references public.challenge_docs(id) on delete cascade,
  q       text not null,
  opts    text[] not null check (array_length(opts, 1) between 2 and 6),   -- opts[1] là đáp án đúng
  active  boolean not null default true,
  unique (doc_id, q)
);
alter table public.quiz_questions enable row level security;   -- không policy, không grant: máy khách không đọc được đáp án
revoke all on public.quiz_questions from anon, authenticated;

create table if not exists public.quiz_attempts (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  doc_id       text not null references public.challenge_docs(id) on delete cascade,
  qids         bigint[] not null,
  perms        jsonb not null,            -- perms[i][j] = vị trí gốc (0 = đúng) của phương án hiển thị thứ j ở câu i
  created_at   timestamptz not null default now(),
  expires_at   timestamptz not null default now() + interval '20 minutes',
  submitted_at timestamptz,
  correct      integer,
  total        integer,
  passed       boolean
);
create index if not exists quiz_attempts_user_doc on public.quiz_attempts (user_id, doc_id, created_at desc);
alter table public.quiz_attempts enable row level security;
revoke all on public.quiz_attempts from anon, authenticated;


-- Khoá đường cũ: đọc/cuộn không còn được tính
create or replace function public.challenge_read(p_doc text) returns text
language sql stable security definer set search_path = public as $$ select 'quiz_required'::text $$;
create or replace function public.challenge_import(p_docs text[]) returns integer
language sql stable security definer set search_path = public as $$ select 0 $$;

-- Ra đề mới. Trả về {ok, attempt, doc, total, need, expires_at, done, questions:[{q, options[]}]} hoặc {ok:false, reason}
-- reason: login | closed | bad_doc | no_questions | cooldown(wait) | daily_limit
create or replace function public.quiz_start(p_doc text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); s public.challenge_settings; lastfail timestamptz; n int; att uuid;
        qs bigint[] := '{}'; ps jsonb := '[]'; out jsonb := '[]'; r record; perm int[]; disp jsonb; today int;
begin
  if uid is null then return jsonb_build_object('ok', false, 'reason', 'login'); end if;
  select * into s from public.challenge_settings where id = 1;
  if not coalesce(s.open, false) then return jsonb_build_object('ok', false, 'reason', 'closed'); end if;
  if not exists (select 1 from public.challenge_docs where id = p_doc) then return jsonb_build_object('ok', false, 'reason', 'bad_doc'); end if;
  perform pg_advisory_xact_lock(hashtext('quiz' || uid::text));
  select max(submitted_at) into lastfail from public.quiz_attempts where user_id = uid and doc_id = p_doc and passed = false;
  if lastfail is not null and lastfail > now() - make_interval(secs => s.quiz_cooldown) then
    return jsonb_build_object('ok', false, 'reason', 'cooldown', 'wait', ceil(extract(epoch from lastfail + make_interval(secs => s.quiz_cooldown) - now()))::int);
  end if;
  select count(*) into today from public.quiz_attempts where user_id = uid
    and (created_at at time zone 'Asia/Ho_Chi_Minh')::date = (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  if today >= s.quiz_daily then return jsonb_build_object('ok', false, 'reason', 'daily_limit'); end if;
  select count(*) into n from public.quiz_questions where doc_id = p_doc and active;
  if n = 0 then return jsonb_build_object('ok', false, 'reason', 'no_questions'); end if;
  -- huỷ các đề cũ chưa nộp của tài liệu này
  update public.quiz_attempts set expires_at = now() where user_id = uid and doc_id = p_doc and submitted_at is null and expires_at > now();
  for r in select id, q, opts from public.quiz_questions where doc_id = p_doc and active order by random() limit least(s.quiz_n, n) loop
    select array_agg(i - 1 order by random()) into perm from generate_subscripts(r.opts, 1) i;
    select jsonb_agg(r.opts[p + 1] order by ord) into disp from unnest(perm) with ordinality u(p, ord);
    qs := qs || r.id; ps := ps || jsonb_build_array(to_jsonb(perm));
    out := out || jsonb_build_array(jsonb_build_object('q', r.q, 'options', disp));
  end loop;
  insert into public.quiz_attempts (user_id, doc_id, qids, perms) values (uid, p_doc, qs, ps) returning id into att;
  return jsonb_build_object('ok', true, 'attempt', att, 'doc', p_doc, 'total', array_length(qs, 1),
    'need', ceil(array_length(qs, 1) * s.quiz_pass / 100.0)::int, 'pass', s.quiz_pass,
    'expires_at', now() + interval '20 minutes',
    'done', exists (select 1 from public.challenge_reads where user_id = uid and doc_id = p_doc),
    'questions', out);
end $$;

-- Nộp bài. p_answers[i] = vị trí phương án (0-based) người học chọn ở câu i (-1 / null = bỏ trống).
-- Trả về {ok, passed, correct, total, need, results:[bool], counted: ok|dup|daily_cap|closed|no, reads}
-- hoặc {ok:false, reason: login|not_found|used|expired|too_fast|bad_answers}. Không trả về đáp án đúng.
create or replace function public.quiz_submit(p_attempt uuid, p_answers integer[]) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); s public.challenge_settings; a public.quiz_attempts; tot int; need int; ok int := 0;
        res jsonb := '[]'; i int; pick int; orig int; v_pass boolean; counted text := 'no'; today int;
begin
  if uid is null then return jsonb_build_object('ok', false, 'reason', 'login'); end if;
  select * into s from public.challenge_settings where id = 1;
  perform pg_advisory_xact_lock(hashtext('quiz' || uid::text));
  select * into a from public.quiz_attempts where id = p_attempt and user_id = uid for update;
  if not found then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if a.submitted_at is not null then return jsonb_build_object('ok', false, 'reason', 'used'); end if;
  if a.expires_at <= now() then return jsonb_build_object('ok', false, 'reason', 'expired'); end if;
  if now() < a.created_at + make_interval(secs => s.quiz_min_secs) then return jsonb_build_object('ok', false, 'reason', 'too_fast'); end if;
  tot := array_length(a.qids, 1);
  if p_answers is null or coalesce(array_length(p_answers, 1), 0) <> tot then return jsonb_build_object('ok', false, 'reason', 'bad_answers'); end if;
  for i in 1..tot loop
    pick := p_answers[i]; orig := null;
    if pick is not null and pick >= 0 and pick < jsonb_array_length(a.perms -> (i - 1)) then
      orig := (a.perms -> (i - 1) ->> pick)::int;
    end if;
    if orig = 0 then ok := ok + 1; res := res || 'true'::jsonb; else res := res || 'false'::jsonb; end if;
  end loop;
  need := ceil(tot * s.quiz_pass / 100.0)::int;
  v_pass := ok >= need;
  update public.quiz_attempts set submitted_at = now(), correct = ok, total = tot, passed = v_pass where id = a.id;
  if v_pass then
    if not coalesce(s.open, false) then counted := 'closed';
    elsif exists (select 1 from public.challenge_reads where user_id = uid and doc_id = a.doc_id) then counted := 'dup';
    else
      select count(*) into today from public.challenge_reads where user_id = uid
        and (read_at at time zone 'Asia/Ho_Chi_Minh')::date = (now() at time zone 'Asia/Ho_Chi_Minh')::date;
      if today >= s.daily_cap then counted := 'daily_cap';
      else insert into public.challenge_reads (user_id, doc_id) values (uid, a.doc_id); counted := 'ok'; end if;
    end if;
  end if;
  return jsonb_build_object('ok', true, 'passed', v_pass, 'correct', ok, 'total', tot, 'need', need, 'results', res,
    'counted', counted, 'wait', case when v_pass then 0 else s.quiz_cooldown end,
    'reads', (select count(*) from public.challenge_reads where user_id = uid));
end $$;

-- challenge_me: thêm thông số bài kiểm tra
create or replace function public.challenge_me() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); s public.challenge_settings;
begin
  select * into s from public.challenge_settings where id = 1;
  return jsonb_build_object(
    'settings', jsonb_build_object('open', s.open, 't1_reads', s.t1_reads, 't1_amount', s.t1_amount, 't1_min', s.t1_min, 't2_reads', s.t2_reads, 't2_amount', s.t2_amount, 't2_min', s.t2_min, 'valid_days', s.valid_days, 'daily_cap', s.daily_cap,
                                   'quiz', true, 'quiz_n', s.quiz_n, 'quiz_pass', s.quiz_pass, 'quiz_cooldown', s.quiz_cooldown),
    'login', uid is not null,
    'reads', case when uid is null then '[]'::jsonb else coalesce((select jsonb_agg(doc_id order by read_at) from public.challenge_reads where user_id = uid), '[]'::jsonb) end,
    'today', case when uid is null then 0 else (select count(*) from public.challenge_reads where user_id = uid and (read_at at time zone 'Asia/Ho_Chi_Minh')::date = (now() at time zone 'Asia/Ho_Chi_Minh')::date) end,
    'rewards', case when uid is null then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object('tier', r.tier, 'code', r.code, 'amount', r.amount, 'min_amount', r.min_amount, 'expires_at', r.expires_at,
        'used', exists (select 1 from public.orders o where o.voucher_code = r.code and o.status = 'PAID')) order by r.tier) from public.challenge_rewards r where r.user_id = uid), '[]'::jsonb) end);
end $$;

-- Quản trị: thống kê bài kiểm tra
create or replace function public.quiz_admin_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return jsonb_build_object(
    'questions', (select count(*) from public.quiz_questions where active),
    'attempts', (select count(*) from public.quiz_attempts where submitted_at is not null),
    'passed', (select count(*) from public.quiz_attempts where passed),
    'by_doc', (select jsonb_object_agg(doc_id, jsonb_build_object('tries', t, 'pass', p)) from
               (select doc_id, count(*) t, count(*) filter (where passed) p from public.quiz_attempts where submitted_at is not null group by doc_id) x));
end $$;

revoke all on function public.quiz_start(text), public.quiz_submit(uuid, integer[]), public.quiz_admin_stats() from public, anon;
grant execute on function public.quiz_start(text), public.quiz_submit(uuid, integer[]), public.quiz_admin_stats() to authenticated;

-- (Tuỳ chọn) Xoá các lượt "đã đọc" được tính theo cách cũ (cuộn trang) trước khi có bài kiểm tra,
-- để mọi người làm lại bằng bài kiểm tra. Bỏ dấu -- ở dòng dưới nếu Sếp muốn áp dụng:
-- delete from public.challenge_reads r where not exists (select 1 from public.quiz_attempts a where a.user_id = r.user_id and a.doc_id = r.doc_id and a.passed);
