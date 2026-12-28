import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/server/access";
import { createAdminClient } from "@/lib/supabase/admin";

const MAX_DEVICES = 10;

/** Le serveur envoie des requêtes à cette adresse : on n'accepte que les vrais services de notifications. */
function isPushService(endpoint: string): boolean {
  try {
    const url = new URL(endpoint);
    const host = url.hostname;
    return (
      url.protocol === "https:" &&
      (host === "fcm.googleapis.com" ||
        host.endsWith(".push.apple.com") ||
        host.endsWith(".push.services.mozilla.com") ||
        host.endsWith(".notify.windows.com"))
    );
  } catch {
    return false;
  }
}

/** Relie cet appareil au compte connecté. */
export async function POST(request: NextRequest) {
  const { user, response } = await requireUser();
  if (response) return response;

  const body = await request.json().catch(() => null);
  const endpoint = body?.endpoint;
  const p256dh = body?.keys?.p256dh;
  const auth = body?.keys?.auth;
  if (
    typeof endpoint !== "string" ||
    typeof p256dh !== "string" ||
    typeof auth !== "string" ||
    endpoint.length > 2000 ||
    p256dh.length > 200 ||
    auth.length > 100 ||
    !isPushService(endpoint)
  ) {
    return NextResponse.json({ error: "Appareil non reconnu." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error } = await admin.from("push_subscriptions").upsert(
    { endpoint, p256dh, auth, user_id: user.id, updated_at: new Date().toISOString() },
    { onConflict: "endpoint" }
  );
  if (error) {
    console.error("[push/subscription]", error.message);
    return NextResponse.json({ error: "Enregistrement impossible. Réessaie." }, { status: 500 });
  }

  const { data: old } = await admin
    .from("push_subscriptions")
    .select("endpoint")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false })
    .range(MAX_DEVICES, MAX_DEVICES + 50);
  if (old?.length) {
    await admin.from("push_subscriptions").delete().in("endpoint", old.map((o) => o.endpoint));
  }
  return NextResponse.json({ ok: true });
}

/** Détache cet appareil du compte (déconnexion). */
export async function DELETE(request: NextRequest) {
  const { user, response } = await requireUser();
  if (response) return response;
  const body = await request.json().catch(() => null);
  if (typeof body?.endpoint !== "string") {
    return NextResponse.json({ error: "Appareil non reconnu." }, { status: 400 });
  }
  const { error } = await createAdminClient()
    .from("push_subscriptions")
    .delete()
    .eq("endpoint", body.endpoint)
    .eq("user_id", user.id);
  return error
    ? NextResponse.json({ error: "Réessaie." }, { status: 500 })
    : NextResponse.json({ ok: true });
}
