import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/access";
import { getStripe } from "@/lib/server/stripe";
import { getSiteUrl } from "@/lib/siteUrl";
import { createAdminClient } from "@/lib/supabase/admin";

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
      return_url: `${getSiteUrl()}/account`,
    });
    return NextResponse.json({ url: portal.url });
  } catch (e) {
    console.error("[portal]", e);
    return NextResponse.json({ error: "La page de gestion n'a pas pu s'ouvrir. Réessaie." }, { status: 502 });
  }
}
