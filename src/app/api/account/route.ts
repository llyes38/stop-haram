import { NextResponse } from "next/server";
import { getAccess, requireUser } from "@/lib/server/access";
import { createAdminClient } from "@/lib/supabase/admin";

/** Supprime le compte et toutes ses données. Refusé tant qu'un abonnement va se renouveler. */
export async function DELETE() {
  const { user, response } = await requireUser();
  if (response) return response;
  try {
    const access = await getAccess(user);
    if (access.source === "subscription" && !access.cancelAtPeriodEnd) {
      return NextResponse.json(
        { error: "Résilie d'abord ton abonnement, sinon il continuerait à être débité.", mustCancel: true },
        { status: 409 }
      );
    }
    const { error } = await createAdminClient().auth.admin.deleteUser(user.id);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[account]", e);
    return NextResponse.json({ error: "Suppression impossible pour le moment. Réessaie." }, { status: 500 });
  }
}
