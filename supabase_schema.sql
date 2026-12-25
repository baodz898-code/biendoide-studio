-- Dán toàn bộ đoạn SQL này vào Supabase -> SQL Editor -> Run

create table if not exists public.questions (
  id text primary key,
  subject text not null check (subject in ('Toán', 'Hóa', 'Sinh')),
  topic text not null default 'Chuyên đề chung',
  difficulty text not null default 'Thông hiểu' check (difficulty in ('Nhận biết', 'Thông hiểu', 'Vận dụng', 'Vận dụng cao')),
  format text not null default 'mcq' check (format in ('mcq', 'tf', 'short', 'essay')),
  stem text not null,
  image text,
  options jsonb,
  correct_index integer,
  tf_statements jsonb,
  answer_text text,
  explanation text,
  source_tag text,
  is_variant boolean default false,
  parent_id text,
  created_at timestamptz not null default now()
);

create index if not exists idx_questions_subject on public.questions(subject);
create index if not exists idx_questions_created_at on public.questions(created_at desc);

-- Bật Row Level Security (chỉ cho phép đọc công khai trực tiếp; ghi/xóa đi qua API backend Vercel)
alter table public.questions enable row level security;

drop policy if exists "Public read questions" on public.questions;
create policy "Public read questions"
  on public.questions
  for select
  using (true);
