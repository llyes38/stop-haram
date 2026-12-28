import { NextResponse } from "next/server";
import { requireAccess } from "@/lib/server/access";
import { createAdminClient } from "@/lib/supabase/admin";

/** Inscription au tirage du mois : défi terminé, profil public et Instagram renseigné. */
export async function POST() {
  const { user, response } = await requireAccess();
  if (response) return response;
  const admin = createAdminClient();
  const { data: row, error } = await admin
    .from("leaderboard_entries")
    .select("streak_days, instagram_handle, consent_public")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) return NextResponse.json({ error: "Erreur serveur. Réessaie." }, { status: 500 });

  const refus = !row
    ? "Enregistre d'abord ton profil et publie ton score."
    : row.streak_days < 30
      ? "Termine ton défi 30 jours pour participer au tirage."
      : !row.consent_public
        ? "Accepte d'apparaître dans le classement pour participer."
        : !row.instagram_handle
          ? "Renseigne ton Instagram pour qu'on puisse te contacter si tu gagnes."
          : null;
  if (refus) return NextResponse.json({ error: refus }, { status: 400 });

  const drawMonth = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" }).slice(0, 7);
  const { error: updateError } = await admin
    .from("leaderboard_entries")
    .update({ eligible_for_draw: true, draw_month: drawMonth, updated_at: new Date().toISOString() })
    .eq("user_id", user.id);
  if (updateError) return NextResponse.json({ error: "Erreur lors de l'inscription au tirage" }, { status: 500 });
  return NextResponse.json({ ok: true, draw_month: drawMonth });
}
