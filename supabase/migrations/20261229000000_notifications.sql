-- Rappels de prière et minuteur des notifications. Peut être relancé sans risque.
begin;

create table if not exists public.prayer_prefs (
  user_id uuid primary key references auth.users(id) on delete cascade,
  enabled boolean not null default false,
  city text not null,
  lat double precision not null,
  lon double precision not null,
  timezone text not null,
  method smallint not null default 3,
  school smallint not null default 0,
  prayers text[] not null default '{Fajr,Dhuhr,Asr,Maghrib,Isha}',
  lead smallint not null default 5,
  next_at timestamptz,
  updated_at timestamptz not null default now()
);
create index if not exists prayer_prefs_next_idx on public.prayer_prefs (next_at) where enabled;
alter table public.prayer_prefs enable row level security;

-- Adresses que le minuteur appelle. L'app les remplit toute seule.
create table if not exists public.cron_targets (
  url text primary key,
  bypass text,
  is_live boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.cron_targets enable row level security;
revoke all on public.prayer_prefs, public.cron_targets from anon, authenticated;
grant select, insert, update, delete on public.prayer_prefs, public.cron_targets to service_role;

-- Une seule adresse à la fois : le site en ligne remplace la version d'essai, jamais l'inverse.
create or replace function public.set_cron_target(p_url text, p_bypass text, p_live boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not p_live and exists (select 1 from public.cron_targets where is_live) then return; end if;
  delete from public.cron_targets where url <> p_url;
  insert into public.cron_targets (url, bypass, is_live) values (p_url, p_bypass, p_live)
  on conflict (url) do update set bypass = excluded.bypass, is_live = excluded.is_live, updated_at = now();
end $$;

create or replace function public.due_prayers(p_now timestamptz default now())
returns table (user_id uuid, enabled boolean, city text, lat double precision, lon double precision, timezone text,
               method smallint, school smallint, prayers text[], lead smallint, next_at timestamptz, can_receive boolean)
language sql stable security definer set search_path = '' as $$
  select p.user_id, p.enabled, p.city, p.lat, p.lon, p.timezone, p.method, p.school, p.prayers, p.lead, p.next_at,
         exists (select 1 from public.push_subscriptions s where s.user_id = p.user_id)
         and (
           exists (select 1 from public.stripe_subscriptions b
                    where b.user_id = p.user_id and b.status in ('active', 'trialing', 'past_due'))
           or exists (select 1 from public.access_grants g where g.user_id = p.user_id and g.ends_at > p_now)
         )
    from public.prayer_prefs p
   where p.enabled and p.next_at <= p_now
   order by p.next_at
   limit 500
$$;

commit;

-- Minuteur. Le mot de passe reste dans le coffre de Supabase : rien à copier dans Vercel.
create extension if not exists pg_cron;
create extension if not exists pg_net;

select vault.create_secret(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 'stopharam_cron_secret')
where not exists (select 1 from vault.secrets where name = 'stopharam_cron_secret');

create or replace function public.is_cron_secret(p_secret text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from vault.decrypted_secrets
                  where name = 'stopharam_cron_secret' and decrypted_secret = p_secret)
$$;

-- Appelle l'app quand une prière est due, et toutes les 5 minutes pour le rappel du jour.
create or replace function public.call_app_for_notifications()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if extract(minute from now())::int % 5 <> 0
     and not exists (select 1 from public.prayer_prefs where enabled and next_at <= now()) then
    return;
  end if;
  perform net.http_post(
    url := t.url || '/api/cron/reminders',
    headers := jsonb_strip_nulls(jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'stopharam_cron_secret'),
      'x-vercel-protection-bypass', t.bypass
    )),
    timeout_milliseconds := 60000
  ) from public.cron_targets t;
end $$;

revoke execute on function public.set_cron_target(text, text, boolean) from public, anon, authenticated;
revoke execute on function public.due_prayers(timestamptz) from public, anon, authenticated;
revoke execute on function public.is_cron_secret(text) from public, anon, authenticated;
revoke execute on function public.call_app_for_notifications() from public, anon, authenticated;
grant execute on function public.set_cron_target(text, text, boolean) to service_role;
grant execute on function public.due_prayers(timestamptz) to service_role;
grant execute on function public.is_cron_secret(text) to service_role;

select cron.schedule('stopharam-rappels', '* * * * *', 'select public.call_app_for_notifications()');
select cron.schedule('stopharam-menage', '0 3 * * *',
  $$delete from cron.job_run_details where end_time < now() - interval '3 days'$$);

select jobname, schedule, active from cron.job where jobname like 'stopharam-%';
