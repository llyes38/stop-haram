import type { User } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getStripe, syncSubscription } from "@/lib/server/stripe";
import type { Access } from "@/lib/access";
import { isTrialEmail } from "@/lib/trial";

const ACTIVE = ["active", "trialing", "past_due"];
const STALE_AFTER_MS = 24 * 3600 * 1000;

type SubRow = {
  id: string;
  status: string;
  plan: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
};

export function confirmedEmail(user: User): string | null {
  return user.email && user.email_confirmed_at && !isTrialEmail(user.email) ? user.email.trim().toLowerCase() : null;
}

async function userSubscriptions(userId: string): Promise<SubRow[]> {
  const { data, error } = await createAdminClient()
    .from("stripe_subscriptions")
    .select("id, status, plan, current_period_end, cancel_at_period_end")
    .eq("user_id", userId)
    .order("current_period_end", { ascending: false, nullsFirst: false });
  if (error) throw new Error(`stripe_subscriptions: ${error.message}`);
  return data ?? [];
}

/** Relie au compte les abonnements payés avec le même email. */
async function linkByEmail(user: User): Promise<void> {
  const email = confirmedEmail(user);
  if (!email) return;
  const { error } = await createAdminClient()
    .from("stripe_subscriptions")
    .update({ user_id: user.id })
    .eq("email", email)
    .is("user_id", null);
  if (error) throw new Error(`stripe_subscriptions: ${error.message}`);
}

/** Accès du compte : abonnement Stripe en cours, sinon cadeau encore valable. */
export async function getAccess(user: User): Promise<Access> {
  const admin = createAdminClient();
  const stripe = getStripe();
  await linkByEmail(user);

  let subs = await userSubscriptions(user.id);
  let current = subs.find((s) => ACTIVE.includes(s.status));

  // Fin de période dépassée : un événement Stripe a pu se perdre, on vérifie.
  if (
    current?.current_period_end &&
    Date.parse(current.current_period_end) < Date.now() - STALE_AFTER_MS &&
    stripe
  ) {
    await syncSubscription(admin, stripe, current.id);
    subs = await userSubscriptions(user.id);
    current = subs.find((s) => ACTIVE.includes(s.status));
  }

  const { data: grants, error } = await admin
    .from("access_grants")
    .select("plan, ends_at")
    .eq("user_id", user.id)
    .gt("ends_at", new Date().toISOString())
    .order("ends_at", { ascending: false })
    .limit(1);
  if (error) throw new Error(`access_grants: ${error.message}`);
  const grant = grants?.[0];

  if (current) {
    return {
      active: true,
      source: "subscription",
      plan: current.plan === "annual" ? "annual" : "monthly",
      endsAt: current.current_period_end,
      cancelAtPeriodEnd: current.cancel_at_period_end,
      paymentIssue: current.status === "past_due",
    };
  }
  if (grant) {
    return {
      active: true,
      source: "gift",
      plan: grant.plan === "annual" ? "annual" : "monthly",
      endsAt: grant.ends_at,
      cancelAtPeriodEnd: false,
      paymentIssue: false,
    };
  }
  return { active: false, source: null, plan: null, endsAt: null, cancelAtPeriodEnd: false, paymentIssue: false };
}

export async function getSessionUser(): Promise<User | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
}

type Guard = { user: User; response?: undefined } | { user?: undefined; response: NextResponse };

export async function requireUser(): Promise<Guard> {
  const user = await getSessionUser();
  return user
    ? { user }
    : { response: NextResponse.json({ error: "Connecte-toi pour continuer." }, { status: 401 }) };
}

export async function requireAccess(): Promise<Guard> {
  const guard = await requireUser();
  if (guard.response) return guard;
  const access = await getAccess(guard.user);
  return access.active
    ? guard
    : { response: NextResponse.json({ error: "Abonnement requis." }, { status: 403 }) };
}
