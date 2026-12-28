import { NextRequest, NextResponse } from "next/server";
import { formatTime, nextReminder, type PrayerPrefs } from "@/lib/prayer";
import { sendPushToUser, type PushMessage } from "@/lib/server/push";
import { createAdminClient } from "@/lib/supabase/admin";
import { getVerseOfTheDay } from "@/lib/verseOfTheDay";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const BATCH = 20;
/** Un rappel de prière en retard de plus de 15 minutes ne sert plus à rien. */
const TOO_LATE_MS = 15 * 60_000;

type Job = { userId: string; message: PushMessage; ttl?: number };
type DuePrayer = PrayerPrefs & { user_id: string; next_at: string; can_receive: boolean };
type Admin = ReturnType<typeof createAdminClient>;

async function dailyJobs(admin: Admin): Promise<Job[]> {
  const { data, error } = await admin.rpc("claim_due_reminders");
  if (error) throw new Error(`claim_due_reminders: ${error.message}`);
  const verse = getVerseOfTheDay(new Date());
  const message = {
    title: "StopHaram : tes actions du jour",
    body: `Pense à tes actions du jour. ${verse.texte} (${verse.ref})`,
    url: "/home",
  };
  return ((data ?? []) as { user_id: string }[]).map((u) => ({ userId: u.user_id, message }));
}

async function prayerJobs(admin: Admin): Promise<Job[]> {
  const { data, error } = await admin.rpc("due_prayers");
  if (error) throw new Error(`due_prayers: ${error.message}`);
  const now = Date.now();
  const jobs = await Promise.all(
    ((data ?? []) as DuePrayer[]).map(async (p): Promise<Job | null> => {
      const remindAt = Date.parse(p.next_at);
      // Programme la suivante. Si un autre passage l'a déjà fait, rien n'est modifié et on n'envoie pas.
      const { data: claimed, error: failed } = await admin
        .from("prayer_prefs")
        .update({ next_at: nextReminder(p, new Date(now))?.remindAt ?? null })
        .eq("user_id", p.user_id)
        .eq("next_at", p.next_at)
        .select("user_id");
      if (failed) throw new Error(`prayer_prefs: ${failed.message}`);
      const due = nextReminder(p, new Date(remindAt - 1000));
      if (!claimed?.length || !due || !p.can_receive || now - remindAt > TOO_LATE_MS) return null;
      const time = formatTime(due.at, p.timezone);
      return {
        userId: p.user_id,
        ttl: 15 * 60,
        message: {
          title: p.lead ? `${due.name} à ${time}` : `C'est l'heure de ${due.name}`,
          body: p.lead ? `Dans ${p.lead} minutes, à ${p.city}. Prépare-toi pour la prière.` : `${time}, à ${p.city}.`,
          url: "/home?voir=prieres",
          tag: "priere",
        },
      };
    })
  );
  return jobs.filter((j) => j !== null);
}

/** Appelée par le minuteur de Supabase : envoie les rappels et les prières dont l'heure est arrivée. */
export async function POST(request: NextRequest) {
  const admin = createAdminClient();
  const token = /^Bearer (\S{32,200})$/.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!token) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  const { data: allowed, error } = await admin.rpc("is_cron_secret", { p_secret: token });
  if (error) {
    console.error("[cron/reminders]", error.message);
    return NextResponse.json({ error: "Base indisponible" }, { status: 500 });
  }
  if (allowed !== true) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const found = await Promise.allSettled([dailyJobs(admin), prayerJobs(admin)]);
  const [daily, prayers] = found.map((r) => {
    if (r.status === "fulfilled") return r.value;
    console.error("[cron/reminders]", r.reason);
    return [];
  });

  const jobs = [...prayers, ...daily];
  let sent = 0;
  for (let i = 0; i < jobs.length; i += BATCH) {
    const results = await Promise.allSettled(
      jobs.slice(i, i + BATCH).map((j) => sendPushToUser(j.userId, j.message, j.ttl))
    );
    for (const r of results) {
      if (r.status === "fulfilled") sent += r.value.sent;
      else console.error("[cron/reminders]", r.reason);
    }
  }
  const failed = found.some((r) => r.status === "rejected");
  return NextResponse.json({ daily: daily.length, prayers: prayers.length, sent }, { status: failed ? 500 : 200 });
}
