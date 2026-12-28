-- À lancer une seule fois dans Supabase > SQL Editor, après la migration et la mise en ligne.
-- Supabase appelle l'app toutes les 5 minutes, et l'app envoie les rappels dont l'heure est arrivée.
-- Le résultat affiché en bas est la valeur à copier dans Vercel : CRON_SECRET.
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Crée le mot de passe partagé entre Supabase et l'app, s'il n'existe pas déjà.
select vault.create_secret(
  replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  'stopharam_cron_secret'
)
where not exists (select 1 from vault.secrets where name = 'stopharam_cron_secret');

select cron.schedule('stopharam-rappels', '*/5 * * * *', $$
  select net.http_post(
    url := 'https://stop-haram.com/api/cron/reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'stopharam_cron_secret')
    ),
    timeout_milliseconds := 60000
  )
$$);

select decrypted_secret as "CRON_SECRET" from vault.decrypted_secrets where name = 'stopharam_cron_secret';
