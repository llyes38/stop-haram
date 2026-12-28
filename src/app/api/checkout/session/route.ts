import { NextRequest, NextResponse } from "next/server";
import { ensureGiftCode, giftUrl } from "@/lib/server/gift";
import { getStripe, idOf, isSessionPaid, syncSubscription } from "@/lib/server/stripe";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Résultat d'un paiement, pour la page de confirmation.
 * L'identifiant de session, impossible à deviner, sert de preuve d'achat.
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const sessionId = typeof body?.sessionId === "string" ? body.sessionId.trim() : "";
  if (!/^cs_[A-Za-z0-9_]{10,}$/.test(sessionId)) {
    return NextResponse.json({ error: "Paiement introuvable." }, { status: 400 });
  }
  const stripe = getStripe();
  if (!stripe) return NextResponse.json({ error: "Service indisponible." }, { status: 503 });

  let session;
  try {
    session = await stripe.checkout.sessions.retrieve(sessionId);
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode;
    if (status === 404) return NextResponse.json({ error: "Paiement introuvable." }, { status: 404 });
    console.error("[checkout/session]", e);
    return NextResponse.json({ error: "Vérification impossible. Réessaie." }, { status: 502 });
  }

  if (!isSessionPaid(session)) return NextResponse.json({ paid: false });

  try {
    const admin = createAdminClient();
    if (session.mode === "payment") {
      const gift = await ensureGiftCode(admin, session);
      return gift
        ? NextResponse.json({ paid: true, type: "gift", plan: gift.plan, url: giftUrl(gift.code) })
        : NextResponse.json({ error: "Ce paiement n'est pas un cadeau." }, { status: 400 });
    }
    const subscriptionId = idOf(session.subscription);
    if (subscriptionId) {
      await syncSubscription(admin, stripe, subscriptionId, session.client_reference_id);
    }
    return NextResponse.json({
      paid: true,
      type: "subscription",
      email: session.customer_details?.email ?? null,
    });
  } catch (e) {
    console.error("[checkout/session]", e);
    return NextResponse.json({ error: "Ton paiement est bien reçu, mais l'activation a échoué. Réessaie." }, { status: 503 });
  }
}
