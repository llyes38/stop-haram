import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/access";
import { sendPushToUser } from "@/lib/server/push";
import { allow } from "@/lib/server/rateLimit";

/** Envoie une notification d'essai sur les appareils du compte connecté. */
export async function POST() {
  const { user, response } = await requireUser();
  if (response) return response;
  if (!(await allow(`push-test:${user.id}`, 10, 3600))) {
    return NextResponse.json({ error: "Trop d'essais. Réessaie dans une heure." }, { status: 429 });
  }
  try {
    const { sent, total } = await sendPushToUser(user.id, {
      title: "StopHaram — Test",
      body: "Si tu vois ce message, les notifications fonctionnent.",
      url: "/home",
    });
    if (total === 0) {
      return NextResponse.json({ error: "Cet appareil n'est pas encore enregistré. Active d'abord les notifications." }, { status: 409 });
    }
    if (sent === 0) {
      return NextResponse.json({ error: "L'envoi a échoué. Désactive puis réactive les notifications." }, { status: 502 });
    }
    return NextResponse.json({ sent });
  } catch (e) {
    console.error("[push/test]", e);
    return NextResponse.json({ error: "Les notifications ne sont pas disponibles pour le moment." }, { status: 503 });
  }
}
