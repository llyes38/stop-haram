# Mettre la nouvelle version en ligne

On le fait ensemble, dans cet ordre. Trois outils seulement : Supabase, Stripe et Vercel.
Upstash et QStash ne servent plus.

## 1. Supabase

1. **Sauvegarde** : Database > Backups, ou exporter les tables si le plan gratuit n'en propose pas.
2. **Base** : SQL Editor, coller `supabase/migrations/20261228000000_refonte_base.sql`, puis Run. Il peut être relancé sans risque.
3. **Email de connexion** : Authentication > Emails. Dans les modèles « Magic Link » et « Confirm signup », afficher le code : `Ton code StopHaram : {{ .Token }}`. Garder la longueur du code sur 8 chiffres, comme `CODE_LENGTH` dans `src/app/login/page.tsx`.
4. **Envoi des emails** : relier un service SMTP. L'envoi fourni par Supabase est réservé aux essais et très limité.
5. **Adresses** : Authentication > URL Configuration. Site URL `https://stop-haram.com`, redirection `https://stop-haram.com/auth/callback`.

## 2. Stripe

1. **Webhook** vers `https://stop-haram.com/api/stripe/webhook`, avec ces événements :
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
   `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`.
2. **Portail client** : l'activer, avec le changement de carte et la résiliation.
3. **Emails** : activer le rappel avant renouvellement.
4. **Un seul abonnement par personne** : Settings > Checkout and Payment Links, activer « Limit customers to 1 subscription ». Sinon une personne abonnée mais pas connectée peut payer deux fois.
5. **Prix** : vérifier 9,99 € par mois et 59,94 € par an. Les deux prix « offrir » sont des paiements uniques.

## 3. Vercel (Settings > Environment Variables)

| Nom | Valeur |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `https://stop-haram.com` |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Supabase > Settings > API |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe |
| `STRIPE_PRICE_ID_MONTHLY`, `STRIPE_PRICE_ID_ANNUAL` | prix des abonnements |
| `STRIPE_PRICE_ID_OFFRIR_MONTHLY`, `STRIPE_PRICE_ID_OFFRIR_ANNUAL` | prix des cadeaux |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | clés des notifications : `npx web-push generate-vapid-keys` |
| `VAPID_MAILTO` | `mailto:` suivi de l'email de contact |
| `CRON_SECRET` | donné à l'étape 4 |
| `OPENAI_API_KEY` | OpenAI, pour « Se confier » |

## 4. Rappels automatiques

SQL Editor, coller `supabase/rappels-toutes-les-5-minutes.sql`, puis Run. La valeur affichée est `CRON_SECRET` : la copier dans Vercel, puis redéployer.

## 5. Vérifier

1. Sur iPhone : ajouter l'app à l'écran d'accueil et l'ouvrir depuis l'icône. Sur Android : l'ouvrir dans Chrome.
2. Se connecter, activer les notifications, envoyer un test.
3. Régler le rappel dix minutes plus tard, fermer l'app et attendre.
4. Faire un vrai achat, vérifier la carte « Mon abonnement », puis résilier.

Si un rappel n'arrive pas, regarder les derniers appels dans Supabase :
`select status_code, content, created from net._http_response order by created desc limit 5;`
401 : `CRON_SECRET` différent des deux côtés. 200 avec `"due":0` : personne n'a de rappel à cette heure.
