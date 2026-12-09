-- FitPlan: схема для синхронизации (Supabase / Postgres)
-- Применяется в SQL Editor проекта или через `supabase db push`.
--
-- Модель: local-first. Устройства обмениваются записями {kind, key, updated_at, data},
-- конфликты решаются на клиенте по updated_at (last-write-wins),
-- удаления передаются через tombstones. Доступ — только к своим строкам (RLS).

create extension if not exists "pgcrypto";

create table if not exists public.sync_records (
  user_id     uuid        not null references auth.users (id) on delete cascade,
  kind        text        not null check (kind in ('profile', 'plan', 'log')),
  key         text        not null,
  updated_at  bigint      not null,
  data        jsonb       not null,
  primary key (user_id, kind, key)
);

create table if not exists public.sync_tombstones (
  user_id     uuid        not null references auth.users (id) on delete cascade,
  key         text        not null,
  deleted_at  bigint      not null,
  primary key (user_id, key)
);

create index if not exists sync_records_user_idx on public.sync_records (user_id);

-- RLS: пользователь видит и меняет только свои записи
alter table public.sync_records enable row level security;
alter table public.sync_tombstones enable row level security;

drop policy if exists "own sync_records" on public.sync_records;
create policy "own sync_records" on public.sync_records
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "own sync_tombstones" on public.sync_tombstones;
create policy "own sync_tombstones" on public.sync_tombstones
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
