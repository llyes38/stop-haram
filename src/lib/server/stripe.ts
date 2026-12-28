import Stripe from "stripe";
import type { SupabaseClient } from "@supabase/supabase-js";

let client: Stripe | null = null;

export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  client ??= new Stripe(key);
  return client;
}

const idOf = (v: string | { id: string } | null | undefined): string | null =>
  !v ? null : typeof v === "string" ? v : v.id;

/** Session réglée : payée, ou gratuite grâce à un code promo. */
export function isSessionPaid(session: Stripe.Checkout.Session): boolean {
  return (
    session.status === "complete" &&
    (session.payment_status === "paid" || session.payment_status === "no_payment_required")
  );
}

/** Fin de période : sur l'élément d'abonnement (API récente) ou sur l'abonnement (ancienne). */
function periodEnd(sub: Stripe.Subscription): string | null {
  const ends = sub.items.data
    .map((i) => i.current_period_end)
    .filter((n): n is number => typeof n === "number");
  const legacy = (sub as unknown as { current_period_end?: number }).current_period_end;
  const end = ends.length > 0 ? Math.max(...ends) : legacy;
  return end ? new Date(end * 1000).toISOString() : null;
}

/**
 * Relit l'abonnement chez Stripe et enregistre son état.
 * On relit toujours : les événements Stripe peuvent arriver dans le désordre.
 */
export async function syncSubscription(
  admin: SupabaseClient,
  stripe: Stripe,
  subscriptionId: string,
  userId?: string | null
): Promise<void> {
  const sub = await stripe.subscriptions.retrieve(subscriptionId, { expand: ["customer"] });
  const customer = typeof sub.customer === "object" ? sub.customer : null;
  const email =
    customer && !("deleted" in customer && customer.deleted)
      ? (customer as Stripe.Customer).email
      : null;
  const interval = sub.items.data[0]?.price.recurring?.interval;

  const row: Record<string, unknown> = {
    id: sub.id,
    customer_id: idOf(sub.customer),
    status: sub.status,
    plan: interval === "year" ? "annual" : "monthly",
    current_period_end: periodEnd(sub),
    cancel_at_period_end: sub.cancel_at_period_end || sub.cancel_at != null,
    updated_at: new Date().toISOString(),
  };
  if (email) row.email = email.trim().toLowerCase();

  const { error } = await admin.from("stripe_subscriptions").upsert(row, { onConflict: "id" });
  if (error) throw new Error(`stripe_subscriptions: ${error.message}`);

  if (userId) {
    // Un abonnement déjà relié à un compte ne change jamais de compte.
    const { error: linkError } = await admin
      .from("stripe_subscriptions")
      .update({ user_id: userId })
      .eq("id", sub.id)
      .is("user_id", null);
    if (linkError) throw new Error(`stripe_subscriptions: ${linkError.message}`);
  }
}

export { idOf };
