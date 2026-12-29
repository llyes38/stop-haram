import { NextRequest, NextResponse } from "next/server";
import { LEADS, METHODS, PRAYERS, nextReminder, timesToday, type PrayerPrefs } from "@/lib/prayer";
import { requireUser } from "@/lib/server/access";
import { registerCronTarget } from "@/lib/server/cronTarget";
import { isTimezone } from "@/lib/server/timezone";
import { createAdminClient } from "@/lib/supabase/admin";

const COLUMNS = "enabled, city, lat, lon, timezone, method, school, prayers, lead";

const answer = (prefs: PrayerPrefs | null) => NextResponse.json({ prefs, today: prefs && timesToday(prefs) });

/** Ville, prières choisies et heures du jour. prefs vaut null si aucune ville n'est choisie. */
export async function GET() {
  const { user, response } = await requireUser();
  if (response) return response;
  const { data, error } = await createAdminClient().from("prayer_prefs").select(COLUMNS).eq("user_id", user.id).maybeSingle();
  if (error) {
    console.error("[prayers]", error.message);
    return NextResponse.json({ error: "Chargement impossible. Réessaie." }, { status: 500 });
  }
  await registerCronTarget();
  return answer(data as PrayerPrefs | null);
}

function parse(b: Partial<PrayerPrefs> | null): PrayerPrefs | null {
  if (
    !b ||
    typeof b.enabled !== "boolean" ||
    typeof b.city !== "string" || !b.city.trim() || b.city.length > 100 ||
    typeof b.lat !== "number" || !(Math.abs(b.lat) <= 90) ||
    typeof b.lon !== "number" || !(Math.abs(b.lon) <= 180) ||
    !isTimezone(b.timezone) ||
    !(Number(b.method) in METHODS) ||
    (b.school !== 0 && b.school !== 1) ||
    !LEADS.some((l) => l === b.lead) ||
    !Array.isArray(b.prayers)
  ) {
    return null;
  }
  return {
    enabled: b.enabled,
    city: b.city.trim(),
    lat: Math.round(b.lat * 100) / 100,
    lon: Math.round(b.lon * 100) / 100,
    timezone: b.timezone,
    method: Number(b.method),
    school: b.school,
    prayers: PRAYERS.filter((p) => b.prayers?.includes(p)),
    lead: b.lead as number,
  };
}

export async function PUT(request: NextRequest) {
  const { user, response } = await requireUser();
  if (response) return response;
  const prefs = parse(await request.json().catch(() => null));
  if (!prefs) return NextResponse.json({ error: "Réglages invalides." }, { status: 400 });

  const now = new Date();
  const { error } = await createAdminClient()
    .from("prayer_prefs")
    .upsert({ user_id: user.id, ...prefs, next_at: nextReminder(prefs, now)?.remindAt ?? null, updated_at: now });
  if (error) {
    console.error("[prayers]", error.message);
    return NextResponse.json({ error: "Enregistrement impossible. Réessaie." }, { status: 500 });
  }
  await registerCronTarget();
  return answer(prefs);
}
