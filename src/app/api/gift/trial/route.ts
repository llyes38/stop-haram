import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { allow, visitorKey } from "@/lib/server/rateLimit";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { trialEmail } from "@/lib/trial";

const USED = "Ce lien d'essai n'est pas valable ou a déjà été utilisé.";

/** Lien d'essai (source « essai ») : ouvre un compte sans email ni code et utilise le lien. */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const code = typeof body?.code === "string" ? body.code.trim() : "";
  if (!code || code.length > 64) return NextResponse.json({ error: USED }, { status: 400 });
  // Ce qui est enregistré touche à la religion : l'accord est obligatoire.
  if (body?.consent !== true) return NextResponse.json({ error: "Coche la case pour continuer." }, { status: 400 });
  if (!(await allow(`gift-trial:${visitorKey(request)}`, 10, 3600))) {
    return NextResponse.json({ error: "Trop d'essais. Réessaie dans une heure." }, { status: 429 });
  }

  const admin = createAdminClient();
  let userId: string | null = null;
  try {
    const { data: gift, error } = await admin
      .from("gift_codes")
      .select("code")
      .eq("code", code)
      .eq("source", "essai")
      .is("used_at", null)
      .maybeSingle();
    if (error) throw error;
    if (!gift) return NextResponse.json({ error: USED }, { status: 409 });

    const email = trialEmail(randomUUID());
    const created = await admin.auth.admin.createUser({
      email,
      email_confirm: true,
      user_metadata: { consent_at: new Date().toISOString() },
    });
    if (created.error) throw created.error;
    userId = created.data.user.id;

    const link = await admin.auth.admin.generateLink({ type: "magiclink", email });
    if (link.error) throw link.error;

    const redeemed = await admin.rpc("redeem_gift", { p_code: code, p_user: userId });
    if (redeemed.error) throw redeemed.error;
    if (!redeemed.data?.length) {
      // Le lien vient d'être utilisé ailleurs.
      await admin.auth.admin.deleteUser(userId);
      return NextResponse.json({ error: USED }, { status: 409 });
    }

    const supabase = await createClient();
    const opened = await supabase.auth.verifyOtp({ type: "magiclink", token_hash: link.data.properties.hashed_token });
    if (opened.error) throw opened.error;
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[gift/trial]", e);
    if (userId) {
      // Rien n'a été ouvert : on rend le lien utilisable et on retire le compte vide.
      await admin.from("gift_codes").update({ used_at: null, redeemed_by: null }).eq("code", code).eq("redeemed_by", userId);
      await admin.auth.admin.deleteUser(userId);
    }
    return NextResponse.json({ error: "Ça n'a pas marché. Réessaie dans un instant." }, { status: 500 });
  }
}
