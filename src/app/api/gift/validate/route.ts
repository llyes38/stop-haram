import { NextRequest, NextResponse } from "next/server";
import { allow, visitorKey } from "@/lib/server/rateLimit";
import { createAdminClient } from "@/lib/supabase/admin";

/** Indique si un lien cadeau est encore utilisable, sans l'utiliser. */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const code = typeof body?.code === "string" ? body.code.trim() : "";
  if (!code || code.length > 64) return NextResponse.json({ valid: false });
  if (!(await allow(`gift-check:${visitorKey(request)}`, 30, 3600))) {
    return NextResponse.json({ error: "Trop d'essais. Réessaie plus tard." }, { status: 429 });
  }
  const { data, error } = await createAdminClient()
    .from("gift_codes")
    .select("plan, source")
    .eq("code", code)
    .is("used_at", null)
    .maybeSingle();
  if (error) {
    console.error("[gift/validate]", error.message);
    return NextResponse.json({ error: "Vérification impossible." }, { status: 500 });
  }
  return NextResponse.json(data ? { valid: true, plan: data.plan, trial: data.source === "essai" } : { valid: false });
}
