export type ReminderPrefs = {
  enabled: boolean;
  time: string;
  timezone: string;
  quietStart: string;
  quietEnd: string;
};

export function defaultReminder(): ReminderPrefs {
  return {
    enabled: true,
    time: "20:30",
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Paris",
    quietStart: "23:30",
    quietEnd: "08:00",
  };
}

async function readError(res: Response): Promise<string> {
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  return data.error ?? "Erreur. Réessaie.";
}

/** Réglages enregistrés sur le compte, ou null si rien n'a encore été choisi. */
export async function loadReminder(): Promise<ReminderPrefs | null> {
  const res = await fetch("/api/reminders");
  if (!res.ok) throw new Error(await readError(res));
  return ((await res.json()) as { prefs: ReminderPrefs | null }).prefs;
}

export async function saveReminder(prefs: ReminderPrefs): Promise<void> {
  const res = await fetch("/api/reminders", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(prefs),
  });
  if (!res.ok) throw new Error(await readError(res));
}
