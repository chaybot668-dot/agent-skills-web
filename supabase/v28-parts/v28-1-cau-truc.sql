-- v28 PHẦN 1/6: cấu trúc bảng + hàm ra đề. Chạy phần này trước, rồi lần lượt các phần còn lại. Chạy lại vẫn an toàn.

insert into public.challenge_docs (id) values ('bitcoin-gia-tri'),('cau-tao-blockchain'),('da-dang-hoa-camnang'),('dau-tu-toan-cau'),('dca-camnang'),('etf-camnang'),('ethereum-hop-dong'),('khoa-bitcoin'),('lai-kep-camnang'),('lam-phat-camnang'),('ngan-sach-ca-nhan'),('nhan-dien-lua-dao-camnang'),('quan-tri-rui-ro-camnang'),('quy-khan-cap'),('stablecoin'),('tam-ly-camnang') on conflict (id) do nothing;

alter table public.quiz_questions add column if not exists lang text not null default 'vi';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'quiz_questions_lang_check') then
    alter table public.quiz_questions add constraint quiz_questions_lang_check check (lang in ('vi', 'en'));
  end if;
  if exists (select 1 from pg_constraint where conname = 'quiz_questions_doc_id_q_key') then
    alter table public.quiz_questions drop constraint quiz_questions_doc_id_q_key;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'quiz_questions_doc_lang_q_key') then
    alter table public.quiz_questions add constraint quiz_questions_doc_lang_q_key unique (doc_id, lang, q);
  end if;
end $$;


-- Ra đề theo ngôn ngữ. Bản cũ quiz_start(text) được thay bằng quiz_start(text, text default 'vi').
drop function if exists public.quiz_start(text);
create or replace function public.quiz_start(p_doc text, p_lang text default 'vi') returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); s public.challenge_settings; lastfail timestamptz; n int; att uuid;
        qs bigint[] := '{}'; ps jsonb := '[]'; out jsonb := '[]'; r record; perm int[]; disp jsonb; today int; v_lang text;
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
  v_lang := case when p_lang = 'en' and exists (select 1 from public.quiz_questions where doc_id = p_doc and active and lang = 'en') then 'en' else 'vi' end;
  select count(*) into n from public.quiz_questions where doc_id = p_doc and active and lang = v_lang;
  if n = 0 then return jsonb_build_object('ok', false, 'reason', 'no_questions'); end if;
  -- huỷ các đề cũ chưa nộp của tài liệu này
  update public.quiz_attempts set expires_at = now() where user_id = uid and doc_id = p_doc and submitted_at is null and expires_at > now();
  for r in select id, q, opts from public.quiz_questions where doc_id = p_doc and active and lang = v_lang order by random() limit least(s.quiz_n, n) loop
    select array_agg(i - 1 order by random()) into perm from generate_subscripts(r.opts, 1) i;
    select jsonb_agg(r.opts[p + 1] order by ord) into disp from unnest(perm) with ordinality u(p, ord);
    qs := qs || r.id; ps := ps || jsonb_build_array(to_jsonb(perm));
    out := out || jsonb_build_array(jsonb_build_object('q', r.q, 'options', disp));
  end loop;
  insert into public.quiz_attempts (user_id, doc_id, qids, perms) values (uid, p_doc, qs, ps) returning id into att;
  return jsonb_build_object('ok', true, 'attempt', att, 'doc', p_doc, 'lang', v_lang, 'total', array_length(qs, 1),
    'need', ceil(array_length(qs, 1) * s.quiz_pass / 100.0)::int, 'pass', s.quiz_pass,
    'expires_at', now() + interval '20 minutes',
    'done', exists (select 1 from public.challenge_reads where user_id = uid and doc_id = p_doc),
    'questions', out);
end $$;

revoke all on function public.quiz_start(text, text) from public, anon;
grant execute on function public.quiz_start(text, text) to authenticated;
