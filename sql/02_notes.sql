-- 02_notes.sql
-- Run in Supabase SQL editor

create table if not exists public.notes (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  body text,
  created_at timestamptz not null default now()
);

create index if not exists notes_user_id_idx on public.notes (user_id);

alter table public.notes enable row level security;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'notes'
      and policyname = 'notes_select_own'
  ) then
    create policy "notes_select_own"
      on public.notes
      for select
      using (auth.uid() = user_id);
  end if;

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'notes'
      and policyname = 'notes_insert_own'
  ) then
    create policy "notes_insert_own"
      on public.notes
      for insert
      with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'notes'
      and policyname = 'notes_update_own'
  ) then
    create policy "notes_update_own"
      on public.notes
      for update
      using (auth.uid() = user_id)
      with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'notes'
      and policyname = 'notes_delete_own'
  ) then
    create policy "notes_delete_own"
      on public.notes
      for delete
      using (auth.uid() = user_id);
  end if;
end $$;

