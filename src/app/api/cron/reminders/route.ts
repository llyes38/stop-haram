import { timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { sendPushToUser } from "@/lib/server/push";
import { createAdminClient } from "@/lib/supabase/admin";
import { getVerseOfTheDay } from "@/lib/verseOfTheDay";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const BATCH = 20;

/** Refuse tout si CRON_SECRET n'est pas défini. */
function isAuthorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Appelée toutes les 5 minutes par Supabase : envoie les rappels dont l'heure est arrivée. */
export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const { data, error } = await createAdminClient().rpc("claim_due_reminders");
  if (error) {
    console.error("[cron/reminders]", error.message);
    return NextResponse.json({ error: "Base indisponible" }, { status: 500 });
  }

  const users = (data ?? []) as { user_id: string }[];
  const verse = getVerseOfTheDay(new Date());
  const message = {
    title: "StopHaram — Actions du jour",
    body: `Pense à tes actions du jour. ${verse.texte} (${verse.ref})`,
    url: "/home",
  };

  let sent = 0;
  for (let i = 0; i < users.length; i += BATCH) {
    const results = await Promise.allSettled(
      users.slice(i, i + BATCH).map((u) => sendPushToUser(u.user_id, message))
    );
    for (const r of results) {
      if (r.status === "fulfilled") sent += r.value.sent;
      else console.error("[cron/reminders]", r.reason);
    }
  }
  return NextResponse.json({ due: users.length, sent });
}
