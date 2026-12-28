import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/server/access";
import { createAdminClient } from "@/lib/supabase/admin";

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

function isTimezone(tz: unknown): tz is string {
  if (typeof tz !== "string" || tz.length > 60) return false;
  try {
    new Intl.DateTimeFormat("fr", { timeZone: tz });
    return /^[A-Za-z_]+(\/[A-Za-z0-9_+-]+)*$/.test(tz);
  } catch {
    return false;
  }
}

/** Réglages du rappel quotidien. null si la personne n'a encore rien choisi. */
export async function GET() {
  const { user, response } = await requireUser();
  if (response) return response;
  const { data, error } = await createAdminClient()
    .from("reminder_prefs")
    .select("enabled, remind_at, timezone, quiet_start, quiet_end")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) {
    console.error("[reminders]", error.message);
    return NextResponse.json({ error: "Chargement impossible. Réessaie." }, { status: 500 });
  }
  return NextResponse.json({
    prefs: data && {
      enabled: data.enabled,
      time: data.remind_at.slice(0, 5),
      timezone: data.timezone,
      quietStart: data.quiet_start.slice(0, 5),
      quietEnd: data.quiet_end.slice(0, 5),
    },
  });
}

export async function PUT(request: NextRequest) {
  const { user, response } = await requireUser();
  if (response) return response;
  const b = await request.json().catch(() => null);
  if (
    typeof b?.enabled !== "boolean" ||
    !TIME.test(b.time) ||
    !TIME.test(b.quietStart) ||
    !TIME.test(b.quietEnd) ||
    !isTimezone(b.timezone)
  ) {
    return NextResponse.json({ error: "Réglages invalides." }, { status: 400 });
  }
  const { error } = await createAdminClient().rpc("save_reminder_prefs", {
    p_user: user.id,
    p_enabled: b.enabled,
    p_at: b.time,
    p_tz: b.timezone,
    p_quiet_start: b.quietStart,
    p_quiet_end: b.quietEnd,
  });
  if (error) {
    console.error("[reminders]", error.message);
    return NextResponse.json({ error: "Enregistrement impossible. Réessaie." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
