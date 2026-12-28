import { NextResponse } from "next/server";
import { getAccess, requireUser } from "@/lib/server/access";
import { giftUrl, newGiftCode } from "@/lib/server/gift";
import { allow } from "@/lib/server/rateLimit";
import { createAdminClient } from "@/lib/supabase/admin";

const DAYS = 30;

/**
 * Mois à offrir gagné avec les points. Les points sont comptés sur le téléphone,
 * donc le serveur limite : abonnés seulement, un lien tous les 30 jours.
 */
export async function POST() {
  const { user, response } = await requireUser();
  if (response) return response;
  const access = await getAccess(user);
  if (access.source !== "subscription") {
    return NextResponse.json({ error: "Réservé aux personnes abonnées." }, { status: 403 });
  }
  if (!(await allow(`gift-points:${user.id}`, 1, DAYS * 86400))) {
    return NextResponse.json({ error: "Tu peux offrir un mois tous les 30 jours." }, { status: 429 });
  }
  const code = newGiftCode();
  const { error } = await createAdminClient()
    .from("gift_codes")
    .insert({ code, plan: "monthly", source: "points", created_by: user.id });
  if (error) {
    console.error("[gift/points]", error.message);
    await createAdminClient().from("rate_limits").delete().eq("key", `gift-points:${user.id}`);
    return NextResponse.json({ error: "Le lien n'a pas pu être créé. Réessaie." }, { status: 500 });
  }
  return NextResponse.json({ url: giftUrl(code) });
}
