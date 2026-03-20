-- =====================================================
-- 우리 반 통계 탐구 앱 - Supabase 초기 설정 SQL
-- Supabase > SQL Editor에 이 내용을 붙여넣고 실행하세요
-- =====================================================

-- 1. KV 스토어 테이블 생성
create table if not exists kv_store (
  key         text primary key,
  value       jsonb not null,
  updated_at  timestamptz default now()
);

-- 2. updated_at 자동 갱신 트리거
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create or replace trigger kv_store_updated_at
  before update on kv_store
  for each row execute function update_updated_at();

-- 3. 인덱스 (prefix 검색 성능 향상)
create index if not exists kv_store_key_prefix on kv_store (key text_pattern_ops);

-- 4. RLS(Row Level Security) - anon 사용자도 읽기/쓰기 허용
alter table kv_store enable row level security;

create policy "anyone can read"
  on kv_store for select
  using (true);

create policy "anyone can insert"
  on kv_store for insert
  with check (true);

create policy "anyone can update"
  on kv_store for update
  using (true);

-- 5. 오래된 데이터 자동 삭제 (7일 이후)
-- 필요 없으면 아래 두 줄을 삭제하세요
create extension if not exists pg_cron;
select cron.schedule('cleanup-old-kv', '0 3 * * *',
  $$delete from kv_store where updated_at < now() - interval '7 days'$$);
