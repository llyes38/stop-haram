import { NextResponse } from "next/server";
import { vapidPublicKey } from "@/lib/server/push";

export const dynamic = "force-dynamic";

/** Clé publique qui permet au téléphone de s'abonner aux notifications. */
export async function GET() {
  const publicKey = vapidPublicKey();
  return publicKey
    ? NextResponse.json({ publicKey })
    : NextResponse.json({ error: "Notifications non configurées." }, { status: 503 });
}
