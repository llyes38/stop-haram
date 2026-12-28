-- StopHaram — refonte de la base (comptes, abonnements, cadeaux, rappels).
-- À exécuter une fois dans Supabase > SQL Editor. Peut être relancé sans risque.
-- Ne supprime aucune donnée existante.

begin;

-- 1) Progrès : un enregistrement par compte --------------------------------
create table if not exists public.user_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.user_progress enable row level security;

drop policy if exists "read own progress" on public.user_progress;
create policy "read own progress" on public.user_progress
  for select using (auth.uid() = user_id);
drop policy if exists "insert own progress" on public.user_progress;
create policy "insert own progress" on public.user_progress
  for insert with check (auth.uid() = user_id);
drop policy if exists "update own progress" on public.user_progress;
create policy "update own progress" on public.user_progress
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "delete own progress" on public.user_progress;
create policy "delete own progress" on public.user_progress
  for delete using (auth.uid() = user_id);

alter table public.user_progress drop constraint if exists user_progress_size;
alter table public.user_progress add constraint user_progress_size
  check (octet_length(data::text) < 2000000) not valid;

-- 2) Abonnements : copie de l'état Stripe -----------------------------------
create table if not exists public.stripe_subscriptions (
  id text primary key,
  customer_id text not null,
  email text,
  user_id uuid references auth.users(id) on delete set null,
  status text not null,
  plan text,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists stripe_subscriptions_user_idx on public.stripe_subscriptions (user_id);
create index if not exists stripe_subscriptions_email_idx on public.stripe_subscriptions (email);
alter table public.stripe_subscriptions enable row level security;

-- 3) Accès offerts (cadeaux) -------------------------------------------------
create table if not exists public.gift_codes (
  code text primary key,
  plan text not null check (plan in ('monthly', 'annual')),
  stripe_session_id text unique,
  created_at timestamptz default now(),
  used_at timestamptz
);
alter table public.gift_codes alter column stripe_session_id drop not null;
alter table public.gift_codes add column if not exists source text not null default 'stripe';
alter table public.gift_codes add column if not exists created_by uuid references auth.users(id) on delete set null;
alter table public.gift_codes add column if not exists redeemed_by uuid references auth.users(id) on delete set null;
create index if not exists gift_codes_created_by_idx on public.gift_codes (created_by);
-- Cette table était lisible et modifiable avec la clé publique.
alter table public.gift_codes enable row level security;

create table if not exists public.access_grants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  gift_code text unique references public.gift_codes(code) on delete set null,
  plan text not null,
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists access_grants_user_idx on public.access_grants (user_id, ends_at);
alter table public.access_grants enable row level security;

-- Utilise un code une seule fois et ajoute la durée à la suite d'un cadeau en cours.
create or replace function public.redeem_gift(p_code text, p_user uuid)
returns table (plan text, ends_at timestamptz)
language plpgsql security definer set search_path = '' as $$
declare
  v_plan text;
  v_start timestamptz;
  v_end timestamptz;
begin
  perform pg_advisory_xact_lock(hashtext('gift:' || p_user::text));

  update public.gift_codes g
     set used_at = now(), redeemed_by = p_user
   where g.code = p_code and g.used_at is null
  returning g.plan into v_plan;
  if v_plan is null then
    return;
  end if;

  select greatest(now(), coalesce(max(a.ends_at), now())) into v_start
    from public.access_grants a where a.user_id = p_user;
  v_end := v_start + case when v_plan = 'annual' then interval '1 year' else interval '1 month' end;

  insert into public.access_grants (user_id, gift_code, plan, starts_at, ends_at)
  values (p_user, p_code, v_plan, now(), v_end);
  return query select v_plan, v_end;
end $$;

-- 4) Notifications -------------------------------------------------------------
create table if not exists public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  p256dh text not null,
  auth text not null,
  updated_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;

create table if not exists public.reminder_prefs (
  user_id uuid primary key references auth.users(id) on delete cascade,
  enabled boolean not null default true,
  remind_at time not null default '20:30',
  timezone text not null default 'Europe/Paris',
  quiet_start time not null default '23:30',
  quiet_end time not null default '08:00',
  last_sent_on date,
  updated_at timestamptz not null default now()
);
alter table public.reminder_prefs enable row level security;

-- Heure réelle du rappel : décalée à la fin des heures calmes si besoin.
-- Jamais après 23:50, sinon le passage suivant tombe le lendemain et le rappel est perdu.
create or replace function public.reminder_time(p_at time, p_start time, p_end time)
returns time language sql immutable set search_path = '' as $$
  select least(time '23:50', case
    when p_start = p_end then p_at
    when p_start < p_end and p_at >= p_start and p_at < p_end then p_end
    when p_start > p_end and (p_at >= p_start or p_at < p_end) then p_end
    else p_at
  end)
$$;

-- Enregistre les préférences. Un nouvel horaire encore à venir part le jour même ; si l'heure est déjà passée, le premier rappel part demain.
create or replace function public.save_reminder_prefs(
  p_user uuid, p_enabled boolean, p_at time, p_tz text, p_quiet_start time, p_quiet_end time
) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_local timestamp := now() at time zone p_tz;
  v_passed boolean := v_local::time >= public.reminder_time(p_at, p_quiet_start, p_quiet_end);
begin
  insert into public.reminder_prefs as r
    (user_id, enabled, remind_at, timezone, quiet_start, quiet_end, last_sent_on, updated_at)
  values (p_user, p_enabled, p_at, p_tz, p_quiet_start, p_quiet_end,
          case when v_passed then v_local::date end, now())
  on conflict (user_id) do update set
    enabled = excluded.enabled, remind_at = excluded.remind_at, timezone = excluded.timezone,
    quiet_start = excluded.quiet_start, quiet_end = excluded.quiet_end,
    last_sent_on = excluded.last_sent_on,
    updated_at = now();
end $$;

-- Réserve les rappels à envoyer maintenant : un par compte et par jour, avec accès actif.
create or replace function public.claim_due_reminders(p_now timestamptz default now())
returns table (user_id uuid) language sql security definer set search_path = '' as $$
  update public.reminder_prefs r
     set last_sent_on = (p_now at time zone r.timezone)::date
   where r.enabled
     and (r.last_sent_on is null or r.last_sent_on < (p_now at time zone r.timezone)::date)
     and (p_now at time zone r.timezone)::time
         >= public.reminder_time(r.remind_at, r.quiet_start, r.quiet_end)
     and (p_now at time zone r.timezone)::time
         - public.reminder_time(r.remind_at, r.quiet_start, r.quiet_end) < interval '2 hours'
     and exists (select 1 from public.push_subscriptions s where s.user_id = r.user_id)
     and (
       exists (select 1 from public.stripe_subscriptions b
                where b.user_id = r.user_id and b.status in ('active', 'trialing', 'past_due'))
       or exists (select 1 from public.access_grants g
                where g.user_id = r.user_id and g.ends_at > p_now)
     )
  returning r.user_id
$$;

-- 5) Classement -----------------------------------------------------------------
create table if not exists public.leaderboard_entries (
  device_key text primary key,
  display_name text not null,
  instagram_handle text,
  score integer not null default 0,
  streak_days integer not null default 0,
  challenge_id text not null default 'challenge_30d_v1',
  completed_at timestamptz,
  consent_public boolean not null default false,
  eligible_for_draw boolean not null default false,
  draw_month text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table public.leaderboard_entries add column if not exists user_id uuid unique references auth.users(id) on delete cascade;
-- Cette table était lisible et modifiable avec la clé publique.
alter table public.leaderboard_entries enable row level security;

-- 6) Limite d'utilisation (IA, etc.) ----------------------------------------------
create table if not exists public.rate_limits (
  key text primary key,
  count integer not null,
  reset_at timestamptz not null
);
alter table public.rate_limits enable row level security;

create or replace function public.hit_rate_limit(p_key text, p_max integer, p_seconds integer)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_count integer;
begin
  insert into public.rate_limits as l (key, count, reset_at)
  values (p_key, 1, now() + make_interval(secs => p_seconds))
  on conflict (key) do update set
    count = case when l.reset_at <= now() then 1 else l.count + 1 end,
    reset_at = case when l.reset_at <= now() then excluded.reset_at else l.reset_at end
  returning l.count into v_count;
  return v_count <= p_max;
end $$;

-- 7) Ces fonctions sont réservées au serveur -----------------------------------------
revoke execute on function public.redeem_gift(text, uuid) from public, anon, authenticated;
revoke execute on function public.save_reminder_prefs(uuid, boolean, time, text, time, time) from public, anon, authenticated;
revoke execute on function public.claim_due_reminders(timestamptz) from public, anon, authenticated;
revoke execute on function public.hit_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.redeem_gift(text, uuid) to service_role;
grant execute on function public.save_reminder_prefs(uuid, boolean, time, text, time, time) to service_role;
grant execute on function public.claim_due_reminders(timestamptz) to service_role;
grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;

commit;
