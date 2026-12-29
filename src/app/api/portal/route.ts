import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { requireUser } from "@/lib/server/access";
import { getStripe } from "@/lib/server/stripe";
import { getSiteUrl } from "@/lib/siteUrl";
import { createAdminClient } from "@/lib/supabase/admin";

/** Réglage de l'espace client : créé une fois par l'app, retrouvé ensuite. Rien à régler dans Stripe. */
async function portalConfiguration(stripe: Stripe): Promise<string> {
  const { data } = await stripe.billingPortal.configurations.list({ active: true, limit: 100 });
  const mine = data.find((c) => c.metadata?.app === "stopharam");
  if (mine) return mine.id;
  const created = await stripe.billingPortal.configurations.create({
    metadata: { app: "stopharam" },
    features: {
      payment_method_update: { enabled: true },
      invoice_history: { enabled: true },
      subscription_cancel: { enabled: true, mode: "at_period_end" },
    },
  });
  return created.id;
}

/** Ouvre l'espace Stripe : changer de carte, factures, résilier. */
export async function POST() {
  const { user, response } = await requireUser();
  if (response) return response;
  const stripe = getStripe();
  if (!stripe) return NextResponse.json({ error: "Service indisponible." }, { status: 503 });

  const { data, error } = await createAdminClient()
    .from("stripe_subscriptions")
    .select("customer_id")
    .eq("user_id", user.id)
    .order("current_period_end", { ascending: false, nullsFirst: false })
    .limit(1);
  if (error) return NextResponse.json({ error: "Réessaie dans un instant." }, { status: 500 });
  if (!data?.length) return NextResponse.json({ error: "Aucun abonnement sur ce compte." }, { status: 404 });

  try {
    const portal = await stripe.billingPortal.sessions.create({
      customer: data[0].customer_id,
      configuration: await portalConfiguration(stripe),
      return_url: `${getSiteUrl()}/account`,
    });
    return NextResponse.json({ url: portal.url });
  } catch (e) {
    console.error("[portal]", e);
    return NextResponse.json({ error: "La page de gestion n'a pas pu s'ouvrir. Réessaie." }, { status: 502 });
  }
}
