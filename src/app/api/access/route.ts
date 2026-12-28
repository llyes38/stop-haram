import { NextRequest, NextResponse } from "next/server";
import { getAccess, requireUser } from "@/lib/server/access";
import { getStripe, idOf, isSessionPaid, syncSubscription } from "@/lib/server/stripe";
import { allow } from "@/lib/server/rateLimit";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Renvoie l'accès du compte. Au passage, rattache si besoin :
 * - `sessionId` : le paiement qui vient d'être fait ;
 * - `giftCode` : le cadeau reçu par lien.
 */
export async function POST(request: NextRequest) {
  const { user, response } = await requireUser();
  if (response) return response;
  const body = await request.json().catch(() => ({}));

  try {
    const admin = createAdminClient();
    let notice: string | null = null;

    if (typeof body?.sessionId === "string" && body.sessionId.startsWith("cs_")) {
      const stripe = getStripe();
      const session = stripe && (await stripe.checkout.sessions.retrieve(body.sessionId));
      const subscriptionId = session && idOf(session.subscription);
      if (stripe && session && subscriptionId && isSessionPaid(session)) {
        await syncSubscription(admin, stripe, subscriptionId, user.id);
      }
    }

    if (typeof body?.giftCode === "string" && body.giftCode) {
      if (!(await allow(`gift:${user.id}`, 10, 3600))) {
        return NextResponse.json({ error: "Trop d'essais. Réessaie dans une heure." }, { status: 429 });
      }
      const { data, error } = await admin.rpc("redeem_gift", {
        p_code: body.giftCode.trim(),
        p_user: user.id,
      });
      if (error) throw new Error(`redeem_gift: ${error.message}`);
      if (!data?.length) {
        const { data: mine } = await admin
          .from("gift_codes")
          .select("code")
          .eq("code", body.giftCode.trim())
          .eq("redeemed_by", user.id)
          .maybeSingle();
        if (!mine) notice = "Ce lien cadeau n'est pas valable ou a déjà été utilisé.";
      }
    }

    return NextResponse.json({ access: await getAccess(user), notice });
  } catch (e) {
    console.error("[access]", e);
    return NextResponse.json({ error: "Vérification impossible pour le moment." }, { status: 503 });
  }
}
