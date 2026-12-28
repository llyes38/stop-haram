import { NextRequest, NextResponse } from "next/server";
import { requireAccess } from "@/lib/server/access";
import { createAdminClient } from "@/lib/supabase/admin";

const CHALLENGE_ID = "challenge_30d_v1";
const FIELDS =
  "display_name, instagram_handle, score, streak_days, completed_at, consent_public, eligible_for_draw, draw_month, updated_at";

const fail = (e: { message: string }) => {
  console.error("[community/entry]", e.message);
  return NextResponse.json({ error: "Erreur serveur. Réessaie." }, { status: 500 });
};

const int = (v: unknown, max: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(0, Math.round(v))) : 0;

function readScore(b: Record<string, unknown> | null) {
  const completed = typeof b?.completed_at === "string" ? Date.parse(b.completed_at) : NaN;
  return {
    // Score maximal possible : 30 jours x 10 points + 50 + 150.
    score: int(b?.score, 500),
    streak_days: int(b?.streak_days, 30),
    completed_at: Number.isFinite(completed) ? new Date(completed).toISOString() : null,
  };
}

/** Profil communauté du compte connecté. */
export async function GET() {
  const { user, response } = await requireAccess();
  if (response) return response;
  const { data, error } = await createAdminClient()
    .from("leaderboard_entries")
    .select(FIELDS)
    .eq("user_id", user.id)
    .maybeSingle();
  return error ? fail(error) : NextResponse.json({ entry: data });
}

export async function PUT(request: NextRequest) {
  const { user, response } = await requireAccess();
  if (response) return response;
  const b = await request.json().catch(() => ({}));

  const name = typeof b?.display_name === "string" ? b.display_name.trim() : "";
  if (name.length < 3 || name.length > 20) {
    return NextResponse.json({ error: "Le pseudo doit faire entre 3 et 20 caractères" }, { status: 400 });
  }
  const handle = typeof b.instagram_handle === "string" ? b.instagram_handle.trim().replace(/^@/, "") : "";
  if (handle && !/^[A-Za-z0-9._]{1,30}$/.test(handle)) {
    return NextResponse.json({ error: "Ce nom Instagram n'est pas valide." }, { status: 400 });
  }
  const { data, error } = await createAdminClient()
    .from("leaderboard_entries")
    .upsert(
      {
        device_key: user.id,
        user_id: user.id,
        display_name: name,
        instagram_handle: handle || null,
        ...readScore(b),
        consent_public: b.consent_public === true,
        challenge_id: CHALLENGE_ID,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "device_key" }
    )
    .select(FIELDS)
    .single();
  return error ? fail(error) : NextResponse.json({ entry: data });
}

/** Garde le score à jour pour les personnes déjà visibles dans le classement. */
export async function PATCH(request: NextRequest) {
  const { user, response } = await requireAccess();
  if (response) return response;
  const { error } = await createAdminClient()
    .from("leaderboard_entries")
    .update({ ...readScore(await request.json().catch(() => null)), updated_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .eq("consent_public", true);
  return error ? fail(error) : NextResponse.json({ ok: true });
}

/** Retire le profil du classement et l'efface. */
export async function DELETE() {
  const { user, response } = await requireAccess();
  if (response) return response;
  const { error } = await createAdminClient().from("leaderboard_entries").delete().eq("user_id", user.id);
  return error ? fail(error) : NextResponse.json({ ok: true });
}
