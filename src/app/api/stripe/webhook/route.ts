import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { ensureGiftCode } from "@/lib/server/gift";
import { getStripe, idOf, syncSubscription } from "@/lib/server/stripe";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Événements Stripe à activer : checkout.session.completed,
 * checkout.session.async_payment_succeeded, customer.subscription.created,
 * customer.subscription.updated, customer.subscription.deleted.
 */
export async function POST(request: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) return NextResponse.json({ error: "Webhook non configuré" }, { status: 503 });

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      await request.text(),
      request.headers.get("stripe-signature") ?? "",
      secret
    );
  } catch {
    return NextResponse.json({ error: "Signature invalide" }, { status: 400 });
  }

  try {
    const admin = createAdminClient();
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const session = event.data.object;
        const subscriptionId = idOf(session.subscription);
        if (subscriptionId) {
          await syncSubscription(admin, stripe, subscriptionId, session.client_reference_id);
        } else {
          await ensureGiftCode(admin, session);
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
        await syncSubscription(admin, stripe, event.data.object.id);
        break;
    }
    return NextResponse.json({ received: true });
  } catch (e) {
    // Réponse 500 : Stripe renverra l'événement plus tard.
    console.error("[stripe/webhook]", event.type, e);
    return NextResponse.json({ error: "Traitement impossible" }, { status: 500 });
  }
}
