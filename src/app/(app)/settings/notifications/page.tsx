"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PushPermission from "@/components/PushPermission";
import { defaultReminder, loadReminder, saveReminder, type ReminderPrefs } from "@/lib/reminders";
import { usePushNotifications } from "@/lib/usePushNotifications";

const TIMEZONES = [
  "Europe/Paris",
  "Europe/London",
  "Europe/Brussels",
  "Europe/Madrid",
  "Africa/Algiers",
  "Africa/Casablanca",
  "Africa/Tunis",
  "America/Montreal",
  "America/New_York",
  "America/Los_Angeles",
  "Asia/Dubai",
  "Asia/Istanbul",
  "Africa/Douala",
  "Africa/Abidjan",
];

export default function SettingsNotificationsPage() {
  const router = useRouter();
  const { status: pushStatus, error: pushError, enable } = usePushNotifications();
  const [prefs, setPrefs] = useState<ReminderPrefs>(defaultReminder);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const timezones = TIMEZONES.includes(prefs.timezone) ? TIMEZONES : [prefs.timezone, ...TIMEZONES];

  useEffect(() => {
    loadReminder()
      .then((saved) => saved && setPrefs(saved))
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoaded(true));
  }, []);

  // Autoriser l'appareil suffit pour recevoir le rappel à l'heure affichée.
  const handleEnable = async () => {
    setError(null);
    if (!(await enable())) return;
    const next = { ...prefs, enabled: true };
    setPrefs(next);
    try {
      await saveReminder(next);
      setMessage(`C'est activé : un rappel par jour à ${next.time}.`);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (prefs.enabled && pushStatus !== "subscribed" && !(await enable())) {
        setError("Autorise d'abord les notifications sur cet appareil, sinon le rappel ne peut pas arriver.");
        return;
      }
      await saveReminder(prefs);
      router.replace("/account");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (!loaded) {
    return (
      <div className="w-full flex flex-col px-6 pt-6 pb-8 text-white">
        <p className="text-white/70 text-sm">Chargement…</p>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col px-6 pt-6 pb-8 text-white">
      <header className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <Link
            href="/account"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white/90 hover:bg-white/15"
            aria-label="Retour"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </Link>
          <h1 className="text-xl font-bold tracking-tight text-white">Rappels planifiés</h1>
        </div>
        <p className="text-white/70 text-sm">Un rappel par jour à l&apos;heure de ton choix. Les heures sont dans ton fuseau.</p>
      </header>

      <div className="mb-6">
        <PushPermission status={pushStatus} error={pushError} onEnable={() => void handleEnable()} />
        {message && <p role="status" className="mt-3 text-emerald-200 text-sm text-center">{message}</p>}
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Un seul bloc : Rappel quotidien */}
        <div className="rounded-xl bg-white/5 border border-white/10 p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <label className="text-white/90 text-sm font-medium block">Rappel quotidien</label>
              <p className="text-white/55 text-xs mt-0.5">Recevoir une notification de rappel par jour (check-in, actions du jour) à l&apos;heure choisie.</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={prefs.enabled}
              onClick={() => setPrefs((p) => ({ ...p, enabled: !p.enabled }))}
              className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-400/50 ${prefs.enabled ? "bg-emerald-500" : "bg-white/20"}`}
            >
              <span className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${prefs.enabled ? "translate-x-5" : "translate-x-1"}`} style={{ top: "2px" }} />
            </button>
          </div>
          {prefs.enabled && (
            <div>
              <label htmlFor="daily-checkin-time" className="block text-white/70 text-xs mb-1">Heure du rappel</label>
              <input
                id="daily-checkin-time"
                type="time"
                value={prefs.time}
                onChange={(e) => setPrefs((p) => ({ ...p, time: e.target.value }))}
                className="rounded-lg bg-white/10 border border-white/20 px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
              />
            </div>
          )}
        </div>

        {/* Fuseau */}
        <div>
          <label htmlFor="notif-timezone" className="block text-white/80 text-sm font-medium mb-1.5">Fuseau horaire</label>
          <select
            id="notif-timezone"
            value={prefs.timezone}
            onChange={(e) => setPrefs((p) => ({ ...p, timezone: e.target.value }))}
            className="w-full rounded-xl bg-white/10 border border-white/20 px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
          >
            {timezones.map((tz) => (
              <option key={tz} value={tz} className="bg-[#0d2818] text-white">
                {tz.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </div>

        {/* Heures calmes */}
        <div className="rounded-xl bg-white/5 border border-white/10 p-4 space-y-3">
          <label className="text-white/90 text-sm font-medium">Heures calmes (pas de notif)</label>
          <p className="text-white/60 text-xs">Les rappels tombant dans cette plage sont décalés après la fin.</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="quiet-start" className="block text-white/70 text-xs mb-1">Début</label>
              <input
                id="quiet-start"
                type="time"
                value={prefs.quietStart}
                onChange={(e) => setPrefs((p) => ({ ...p, quietStart: e.target.value }))}
                className="w-full rounded-lg bg-white/10 border border-white/20 px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
              />
            </div>
            <div>
              <label htmlFor="quiet-end" className="block text-white/70 text-xs mb-1">Fin</label>
              <input
                id="quiet-end"
                type="time"
                value={prefs.quietEnd}
                onChange={(e) => setPrefs((p) => ({ ...p, quietEnd: e.target.value }))}
                className="w-full rounded-lg bg-white/10 border border-white/20 px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
              />
            </div>
          </div>
        </div>

        {error && <p role="alert" className="text-amber-200 text-sm text-center">{error}</p>}
        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-xl bg-emerald-500/30 border border-emerald-400/50 py-3 text-emerald-200 font-semibold text-sm hover:bg-emerald-500/40 disabled:opacity-50 transition-colors"
        >
          {saving ? "Enregistrement…" : "Enregistrer"}
        </button>
      </form>
    </div>
  );
}
