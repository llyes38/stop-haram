import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { confirmedEmail, getAccess, getSessionUser } from "@/lib/server/access";
import { getStripe } from "@/lib/server/stripe";
import { getSiteUrl } from "@/lib/siteUrl";

function prices(isGift: boolean): { monthly?: string; annual?: string } {
  const env = process.env;
  return isGift
    ? { monthly: env.STRIPE_PRICE_ID_OFFRIR_MONTHLY, annual: env.STRIPE_PRICE_ID_OFFRIR_ANNUAL }
    : { monthly: env.STRIPE_PRICE_ID_MONTHLY || env.STRIPE_PRICE_ID, annual: env.STRIPE_PRICE_ID_ANNUAL };
}

/**
 * Les deux prix « offrir » étaient inversés dans les réglages Vercel :
 * on choisit d'après le montant, le moins cher étant celui d'un mois.
 */
async function giftPriceId(stripe: Stripe, plan: "monthly" | "annual"): Promise<string | null> {
  const { monthly, annual } = prices(true);
  if (!monthly || !annual) return null;
  const [a, b] = await Promise.all([stripe.prices.retrieve(monthly), stripe.prices.retrieve(annual)]);
  const [cheap, expensive] = (a.unit_amount ?? 0) <= (b.unit_amount ?? 0) ? [a, b] : [b, a];
  return plan === "annual" ? expensive.id : cheap.id;
}

/** Ouvre la page de paiement Stripe : abonnement, ou cadeau pour un proche. */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const plan = body?.plan === "annual" ? "annual" : "monthly";
  const isGift = body?.mode === "offrir";

  const stripe = getStripe();
  if (!stripe) {
    return NextResponse.json({ error: "Le paiement n'est pas disponible pour le moment." }, { status: 503 });
  }

  try {
    const user = await getSessionUser();
    if (user && !isGift) {
      const access = await getAccess(user);
      if (access.source === "subscription") {
        return NextResponse.json({ error: "Tu as déjà un abonnement en cours.", alreadyActive: true }, { status: 409 });
      }
    }

    const price = isGift ? await giftPriceId(stripe, plan) : prices(false)[plan];
    if (!price) {
      console.error("[checkout] prix Stripe manquant", { plan, isGift });
      return NextResponse.json({ error: "Cette offre n'est pas disponible pour le moment." }, { status: 503 });
    }

    const site = getSiteUrl();
    const email = user ? confirmedEmail(user) : null;
    const session = await stripe.checkout.sessions.create({
      mode: isGift ? "payment" : "subscription",
      line_items: [{ price, quantity: 1 }],
      success_url: `${site}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${site}/checkout${isGift ? "?mode=offrir" : ""}`,
      allow_promotion_codes: true,
      ...(user && { client_reference_id: user.id }),
      ...(email && { customer_email: email }),
      ...(isGift && { metadata: { type: "gift", plan } }),
    });
    return NextResponse.json({ url: session.url, sessionId: session.id });
  } catch (e) {
    console.error("[checkout]", e);
    return NextResponse.json({ error: "Le paiement n'a pas pu s'ouvrir. Réessaie." }, { status: 502 });
  }
}
