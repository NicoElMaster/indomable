-- =====================================================================
-- Indomable · Paso 3: widget de Android y fotos privadas
-- =====================================================================

-- Resumen del día para el widget (lo escriben la app y el servidor)
create table if not exists public.widget_state (
  user_id uuid primary key references auth.users on delete cascade,
  token_hash text unique,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.widget_state enable row level security;
drop policy if exists "own widget" on public.widget_state;
create policy "own widget" on public.widget_state for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.widget_state to authenticated;
grant all on public.widget_state to service_role;

-- El widget lee su resumen con un código secreto (solo se guarda su huella SHA-256)
create extension if not exists pgcrypto with schema extensions;
create or replace function public.get_widget(t text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select w.data from public.widget_state w
  where w.token_hash = encode(extensions.digest(t, 'sha256'), 'hex')
  limit 1;
$$;
revoke all on function public.get_widget(text) from public;
grant execute on function public.get_widget(text) to anon, authenticated;

-- Fotos de progreso: bucket privado, cada usuario solo su carpeta
insert into storage.buckets (id, name, public) values ('progress', 'progress', false)
on conflict (id) do nothing;

drop policy if exists "progress select own" on storage.objects;
create policy "progress select own" on storage.objects for select to authenticated
  using (bucket_id = 'progress' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "progress insert own" on storage.objects;
create policy "progress insert own" on storage.objects for insert to authenticated
  with check (bucket_id = 'progress' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "progress update own" on storage.objects;
create policy "progress update own" on storage.objects for update to authenticated
  using (bucket_id = 'progress' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "progress delete own" on storage.objects;
create policy "progress delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'progress' and (storage.foldername(name))[1] = (select auth.uid())::text);
