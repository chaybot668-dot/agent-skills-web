-- WISTONE CAPITAL: lớp học VIDEO Supreme (trang learn.html): bài xem thử miễn phí, bài khóa, EXP/cấp, link nhóm chat.
-- Chạy trong Supabase > SQL Editor SAU schema-v11 (diễn đàn) và v19 (Supreme). An toàn khi chạy lại; KHÔNG xóa hay sửa dữ liệu cũ.
-- Phân quyền do MÁY CHỦ cưỡng chế:
--   * Tên bài, mô tả, cấp, EXP: ai cũng xem được (để thấy lộ trình và nút mở khóa).
--   * Đường dẫn video (bảng supreme_lesson_media): chỉ thành viên Supreme còn hạn, HOẶC bài được đánh dấu "miễn phí xem thử".
--   * Link nhóm chat: chỉ thành viên Supreme còn hạn.
-- Video: nên dùng YouTube "Không công khai" hoặc Vimeo (nhúng), hoặc tải lên kho riêng 'supreme-videos'.

-- 1) Bài học (thông tin hiển thị công khai, KHÔNG chứa đường dẫn video)
create table if not exists public.supreme_lessons (
  id          bigint generated always as identity primary key,
  level       integer not null default 1 check (level between 1 and 20),
  pos         integer not null default 0,
  title       text not null check (char_length(title) between 3 and 160),
  summary     text not null default '' check (char_length(summary) <= 1200),
  duration_s  integer not null default 0 check (duration_s between 0 and 36000),
  free        boolean not null default false,                     -- true: ai đăng nhập cũng xem được (bài xem thử)
  exp         integer not null default 50 check (exp between 0 and 1000),
  published   boolean not null default false,
  created_at  timestamptz not null default now()
);
-- Nếu bạn đã chạy bản v22 cũ (có cột provider/ref): chuyển sang bảng media rồi bỏ cột cũ.
alter table public.supreme_lessons add column if not exists free boolean not null default false;
alter table public.supreme_lessons add column if not exists exp integer not null default 50;
create table if not exists public.supreme_lesson_media (
  lesson_id bigint primary key references public.supreme_lessons(id) on delete cascade,
  provider  text not null default 'youtube' check (provider in ('youtube', 'vimeo', 'storage')),
  ref       text not null check (char_length(ref) between 3 and 300)   -- youtube: mã video; vimeo: số video; storage: đường dẫn tệp trong kho supreme-videos
);
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'supreme_lessons' and column_name = 'ref') then
    insert into public.supreme_lesson_media (lesson_id, provider, ref) select id, provider, ref from public.supreme_lessons on conflict (lesson_id) do nothing;
    alter table public.supreme_lessons drop column provider;
    alter table public.supreme_lessons drop column ref;
  end if;
end $$;
create index if not exists supreme_lessons_order on public.supreme_lessons (level, pos, id);

alter table public.supreme_lessons enable row level security;
drop policy if exists "sl_read" on public.supreme_lessons;
create policy "sl_read" on public.supreme_lessons for select to anon, authenticated using (published or public.is_admin());
drop policy if exists "sl_admin" on public.supreme_lessons;
create policy "sl_admin" on public.supreme_lessons for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select on public.supreme_lessons to anon;
grant select, insert, update, delete on public.supreme_lessons to authenticated;
grant all on public.supreme_lessons to service_role;

alter table public.supreme_lesson_media enable row level security;
drop policy if exists "slm_read" on public.supreme_lesson_media;
create policy "slm_read" on public.supreme_lesson_media for select to authenticated using (
  public.is_admin() or exists (select 1 from public.supreme_lessons l where l.id = lesson_id and l.published and (public.forum_ok() or (l.free and auth.uid() is not null)))
);
drop policy if exists "slm_admin" on public.supreme_lesson_media;
create policy "slm_admin" on public.supreme_lesson_media for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.supreme_lesson_media to authenticated;
grant all on public.supreme_lesson_media to service_role;

-- 2) Tiến độ + EXP của từng người (chỉ đọc và ghi dòng của chính mình; chỉ ghi được bài mình có quyền xem)
create table if not exists public.supreme_progress (
  user_id    uuid not null references auth.users(id) on delete cascade,
  lesson_id  bigint not null references public.supreme_lessons(id) on delete cascade,
  done       boolean not null default false,
  opened_at  timestamptz not null default now(),
  primary key (user_id, lesson_id)
);
alter table public.supreme_progress enable row level security;
drop policy if exists "sp_own_read" on public.supreme_progress;
create policy "sp_own_read" on public.supreme_progress for select to authenticated using (user_id = auth.uid());
drop policy if exists "sp_own_write" on public.supreme_progress;
create policy "sp_own_write" on public.supreme_progress for insert to authenticated with check (
  user_id = auth.uid() and (public.forum_ok() or exists (select 1 from public.supreme_lessons l where l.id = lesson_id and l.published and l.free))
);
drop policy if exists "sp_own_update" on public.supreme_progress;
create policy "sp_own_update" on public.supreme_progress for update to authenticated using (user_id = auth.uid()) with check (
  user_id = auth.uid() and (public.forum_ok() or exists (select 1 from public.supreme_lessons l where l.id = lesson_id and l.published and l.free))
);
grant select, insert, update on public.supreme_progress to authenticated;
grant all on public.supreme_progress to service_role;

-- 3) Cài đặt Supreme (link nhóm chat Telegram/Zalo/Discord...). Chỉ thành viên còn hạn đọc được; admin sửa.
create table if not exists public.supreme_settings (
  key   text primary key check (key in ('chat_url')),
  value text not null default '' check (char_length(value) <= 300)
);
alter table public.supreme_settings enable row level security;
drop policy if exists "ss_read" on public.supreme_settings;
create policy "ss_read" on public.supreme_settings for select to authenticated using (public.forum_ok());
drop policy if exists "ss_admin" on public.supreme_settings;
create policy "ss_admin" on public.supreme_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.supreme_settings to authenticated;
grant all on public.supreme_settings to service_role;

-- 4) Kho video riêng (tùy chọn): thành viên Supreme còn hạn xem được; bài miễn phí thì người đăng nhập xem được
insert into storage.buckets (id, name, public) values ('supreme-videos', 'supreme-videos', false) on conflict (id) do nothing;
drop policy if exists "supreme_videos_read" on storage.objects;
create policy "supreme_videos_read" on storage.objects for select to authenticated using (
  bucket_id = 'supreme-videos' and (
    public.forum_ok() or exists (select 1 from public.supreme_lesson_media m join public.supreme_lessons l on l.id = m.lesson_id where m.provider = 'storage' and m.ref = name and l.published and l.free)
  )
);
drop policy if exists "supreme_videos_admin" on storage.objects;
create policy "supreme_videos_admin" on storage.objects for all to authenticated using (bucket_id = 'supreme-videos' and public.is_admin()) with check (bucket_id = 'supreme-videos' and public.is_admin());

-- Kiểm tra:
select (select count(*) from public.supreme_lessons) as so_bai, (select count(*) from public.supreme_lesson_media) as so_video;
