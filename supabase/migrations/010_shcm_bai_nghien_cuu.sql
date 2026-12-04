-- Bài nghiên cứu: mỗi bài học hoặc chuyên đề làm theo hướng nghiên cứu bài học,
-- gắn môn, người dạy minh họa và các buổi sinh hoạt đã làm. Dùng để đếm "mỗi môn 2 bài mỗi năm".
-- Chỉ thêm bảng mới, không đổi dữ liệu cũ. Chạy một lần trong Supabase › SQL Editor.

create table if not exists public.shcm_lessons (
  id uuid primary key default gen_random_uuid(),
  school_year text not null default '2026-2027',
  subject text not null check (char_length(subject) between 2 and 60),
  kind text not null default 'bai_hoc' check (kind in ('bai_hoc', 'chuyen_de')),
  title text not null check (char_length(title) between 2 and 300),
  problem text check (problem is null or char_length(problem) <= 2000),     -- vấn đề tổ muốn nghiên cứu
  teacher_member_id uuid references public.shcm_members (id) on delete set null, -- người dạy minh họa
  class_name text check (class_name is null or char_length(class_name) <= 40),
  note text check (note is null or char_length(note) <= 2000),
  created_by uuid references public.shcm_profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Một bài nghiên cứu đi qua nhiều buổi (thường Bước 1–2 một buổi, Bước 3–4 một buổi).
-- Bảng nối riêng để gắn được cả buổi đã khóa.
create table if not exists public.shcm_lesson_meetings (
  lesson_id uuid not null references public.shcm_lessons (id) on delete cascade,
  meeting_id uuid not null references public.shcm_meetings (id) on delete cascade,
  primary key (lesson_id, meeting_id)
);
create index if not exists shcm_lesson_meetings_meeting on public.shcm_lesson_meetings (meeting_id);

alter table public.shcm_lessons enable row level security;
alter table public.shcm_lesson_meetings enable row level security;
revoke all on public.shcm_lessons, public.shcm_lesson_meetings from anon;

-- Thành viên đã duyệt xem được; chỉ tổ trưởng thêm, sửa, xóa
drop policy if exists shcm_lessons_select on public.shcm_lessons;
create policy shcm_lessons_select on public.shcm_lessons for select to authenticated using (public.shcm_is_approved());
drop policy if exists shcm_lessons_insert on public.shcm_lessons;
create policy shcm_lessons_insert on public.shcm_lessons for insert to authenticated with check (public.shcm_is_leader());
drop policy if exists shcm_lessons_update on public.shcm_lessons;
create policy shcm_lessons_update on public.shcm_lessons for update to authenticated using (public.shcm_is_leader()) with check (public.shcm_is_leader());
drop policy if exists shcm_lessons_delete on public.shcm_lessons;
create policy shcm_lessons_delete on public.shcm_lessons for delete to authenticated using (public.shcm_is_leader());

drop policy if exists shcm_lesson_meetings_select on public.shcm_lesson_meetings;
create policy shcm_lesson_meetings_select on public.shcm_lesson_meetings for select to authenticated using (public.shcm_is_approved());
drop policy if exists shcm_lesson_meetings_insert on public.shcm_lesson_meetings;
create policy shcm_lesson_meetings_insert on public.shcm_lesson_meetings for insert to authenticated with check (public.shcm_is_leader());
drop policy if exists shcm_lesson_meetings_delete on public.shcm_lesson_meetings;
create policy shcm_lesson_meetings_delete on public.shcm_lesson_meetings for delete to authenticated using (public.shcm_is_leader());

grant select, insert, update, delete on public.shcm_lessons to authenticated;
grant select, insert, delete on public.shcm_lesson_meetings to authenticated;
