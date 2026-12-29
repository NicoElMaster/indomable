-- =====================================================================
-- Indomable · Paso 1: pega TODO esto en Supabase → SQL Editor → Run
-- =====================================================================

-- Ajustes del usuario (metas, hábitos, recordatorios)
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Un registro por día (agua, estudio, hábitos, NoFap, entreno, peso…)
create table if not exists public.days (
  user_id uuid not null references auth.users on delete cascade,
  date date not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);

-- Celulares suscritos a las notificaciones
create table if not exists public.push_subscriptions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

-- Seguridad: cada usuario solo ve y modifica lo suyo
alter table public.profiles enable row level security;
alter table public.days enable row level security;
alter table public.push_subscriptions enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for all to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "own days" on public.days;
create policy "own days" on public.days for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "own subscriptions" on public.push_subscriptions;
create policy "own subscriptions" on public.push_subscriptions for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Permisos explícitos para la API
grant select, insert, update, delete on public.profiles, public.days, public.push_subscriptions to authenticated;
grant all on public.profiles, public.days, public.push_subscriptions to service_role;

-- Extensiones para el reloj de recordatorios
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;
