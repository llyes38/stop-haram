import { NextResponse } from "next/server";
import { requireAccess } from "@/lib/server/access";
import { createAdminClient } from "@/lib/supabase/admin";

const LIMIT = 50;

/** Classement des personnes qui ont accepté d'y apparaître. */
export async function GET() {
  const { user, response } = await requireAccess();
  if (response) return response;
  const { data, error } = await createAdminClient()
    .from("leaderboard_entries")
    .select("user_id, display_name, instagram_handle, score, streak_days, completed_at")
    .eq("challenge_id", "challenge_30d_v1")
    .eq("consent_public", true)
    .not("user_id", "is", null)
    .order("score", { ascending: false })
    .order("completed_at", { ascending: true, nullsFirst: false })
    .order("updated_at", { ascending: true })
    .limit(LIMIT);
  if (error) {
    console.error("[community/leaderboard]", error.message);
    return NextResponse.json({ error: "Impossible de charger le classement" }, { status: 500 });
  }
  return NextResponse.json({
    entries: (data ?? []).map(({ user_id, ...entry }) => ({ ...entry, is_me: user_id === user.id })),
  });
}
