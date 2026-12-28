import { createAdminClient } from "@/lib/supabase/admin";
import { getSiteUrl } from "@/lib/siteUrl";

let done = false;

/**
 * Dit au minuteur de Supabase quelle adresse appeler, pour n'avoir rien à copier à la main.
 * Le site en ligne remplace toujours la version d'essai. Celle-ci est protégée par Vercel :
 * on transmet la clé que Vercel réserve aux appels automatiques.
 */
export async function registerCronTarget(): Promise<void> {
  const env = process.env.VERCEL_ENV;
  if (done || (env !== "production" && env !== "preview")) return;
  const live = env === "production";
  const url = live ? getSiteUrl() : `https://${process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL}`;
  const { error } = await createAdminClient().rpc("set_cron_target", {
    p_url: url,
    p_bypass: live ? null : process.env.VERCEL_AUTOMATION_BYPASS_SECRET ?? null,
    p_live: live,
  });
  if (error) console.error("[cron target]", error.message);
  else done = true;
}
