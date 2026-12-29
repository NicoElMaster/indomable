-- =====================================================================
-- Indomable · Paso 4: IA (notas del coach y control de uso)
-- =====================================================================
create table if not exists public.ai_notes (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  kind text not null,
  ref text,
  data jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists ai_notes_user_kind on public.ai_notes (user_id, kind, created_at desc);
alter table public.ai_notes enable row level security;
drop policy if exists "read own notes" on public.ai_notes;
create policy "read own notes" on public.ai_notes for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "delete own notes" on public.ai_notes;
create policy "delete own notes" on public.ai_notes for delete to authenticated using ((select auth.uid()) = user_id);
grant select, delete on public.ai_notes to authenticated;
grant all on public.ai_notes to service_role;

create table if not exists public.ai_usage (
  user_id uuid not null references auth.users on delete cascade,
  day date not null,
  kind text not null,
  count int not null default 0,
  tokens_in int not null default 0,
  tokens_out int not null default 0,
  primary key (user_id, day, kind)
);
alter table public.ai_usage enable row level security;
drop policy if exists "read own usage" on public.ai_usage;
create policy "read own usage" on public.ai_usage for select to authenticated using ((select auth.uid()) = user_id);
grant select on public.ai_usage to authenticated;
grant all on public.ai_usage to service_role;

-- Suma un uso de forma atómica (solo el servidor)
create or replace function public.ai_bump(p_user uuid, p_day date, p_kind text, p_in int, p_out int)
returns int
language sql
security definer
set search_path = ''
as $$
  insert into public.ai_usage (user_id, day, kind, count, tokens_in, tokens_out)
  values (p_user, p_day, p_kind, 1, p_in, p_out)
  on conflict (user_id, day, kind) do update
    set count = public.ai_usage.count + 1,
        tokens_in = public.ai_usage.tokens_in + excluded.tokens_in,
        tokens_out = public.ai_usage.tokens_out + excluded.tokens_out
  returning count;
$$;
revoke all on function public.ai_bump(uuid, date, text, int, int) from public, anon, authenticated;
grant execute on function public.ai_bump(uuid, date, text, int, int) to service_role;
