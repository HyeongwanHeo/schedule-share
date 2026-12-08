-- 일정 공유 웹앱 스키마 (Supabase SQL Editor 에 붙여넣고 Run)

-- 1) 달력: 공유 코드 하나 = 달력 하나
create table if not exists public.calendars (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique check (char_length(code) = 6),
  name        text not null check (char_length(name) between 1 and 30),
  created_at  timestamptz not null default now()
);

-- 2) 일정: 달력 1 : N 일정
create table if not exists public.events (
  id             uuid primary key default gen_random_uuid(),
  calendar_id    uuid not null references public.calendars(id) on delete cascade,
  title          text not null check (char_length(title) between 1 and 50),
  description    text not null default '' check (char_length(description) <= 300),
  event_date     date not null,
  start_time     time,
  author         text not null check (char_length(author) between 1 and 20),
  password_hash  text not null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists events_calendar_date_idx on public.events (calendar_id, event_date);

-- 3) 접근 제한(RLS)
-- RLS 를 켜고 정책(policy)을 하나도 만들지 않으면 anon / authenticated 키로는
-- 어떤 행도 읽거나 쓸 수 없다. 앱은 서버(API Route)에서 service_role 키로만 접근한다.
alter table public.calendars enable row level security;
alter table public.events    enable row level security;
