"use client";

import Icon from "@/components/Icon";
import { useEffect, useRef, useState } from "react";
import BackButton from "@/components/BackButton";
import CityPicker from "@/components/CityPicker";
import PushPermission from "@/components/PushPermission";
import { BTN_SOFT, CARD, Chevron, Fold } from "@/components/ui";
import { useUrlStep } from "@/lib/nav";
import { formatTime, LEADS, METHODS, PRAYERS, type PrayerPrefs } from "@/lib/prayer";
import { loadPrayers, savePrayers, withCity, type City, type PrayerData } from "@/lib/prayersApi";
import { defaultReminder, loadReminder, saveReminder, type ReminderPrefs } from "@/lib/reminders";
import { usePushNotifications } from "@/lib/usePushNotifications";

const INPUT = "rounded-xl bg-raised px-3 h-11 text-white focus:outline-none focus:ring-2 focus:ring-emerald-400/50";

function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-label={label} aria-checked={checked} onClick={() => onChange(!checked)} className="-my-1 flex h-11 w-14 shrink-0 items-center justify-end">
      <span className={`flex h-8 w-[52px] items-center rounded-full p-1 transition-colors ${checked ? "bg-emerald-500" : "bg-white/20"}`}>
        <span className={`h-6 w-6 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : ""}`} />
      </span>
    </button>
  );
}

/** Tout ce qui envoie une notification. Chaque choix s'enregistre tout seul. */
export default function NotificationsPage() {
  const { status, error: pushError, enable } = usePushNotifications();
  const { value: sheet, open: openSheet, close: closeSheet } = useUrlStep("voir");
  const [daily, setDaily] = useState<ReminderPrefs | null>(null);
  const [prayer, setPrayer] = useState<PrayerData | null>(null);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const [testing, setTesting] = useState(false);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    Promise.all([loadReminder(), loadPrayers()]).then(
      ([d, p]) => {
        setDaily(d ?? { ...defaultReminder(), enabled: false });
        setPrayer(p);
      },
      (e: Error) => setNote({ text: e.message, bad: true })
    );
  }, []);

  useEffect(() => {
    if (!note || note.bad) return;
    const id = setTimeout(() => setNote(null), 2500);
    return () => clearTimeout(id);
  }, [note]);

  /** Un enregistrement à la fois, dans l'ordre des choix. */
  const save = (send: () => Promise<unknown>, undo: () => void) => {
    queue.current = queue.current.then(send).then(
      () => setNote({ text: "Enregistré ✓" }),
      (e: Error) => {
        undo();
        setNote({ text: e.message, bad: true });
      }
    );
  };

  const allowed = async () => {
    if (status === "subscribed" || (await enable())) return true;
    setNote({ text: "Autorise d'abord les notifications sur ce téléphone.", bad: true });
    return false;
  };

  const changeDaily = async (patch: Partial<ReminderPrefs>) => {
    if (!daily || (patch.enabled && !(await allowed()))) return;
    const next = { ...daily, ...patch, timezone: defaultReminder().timezone };
    if (!next.time || !next.quietStart || !next.quietEnd) return;
    setDaily(next);
    save(() => saveReminder(next), () => setDaily(daily));
  };

  const applyPrayer = (next: PrayerPrefs) => {
    const before = prayer;
    setPrayer((p) => ({ today: p?.today ?? null, prefs: next }));
    save(async () => {
      const saved = await savePrayers(next);
      setPrayer((p) => (p?.prefs === next ? { ...saved, prefs: next } : p));
    }, () => setPrayer(before));
  };

  const togglePrayers = async (on: boolean) => {
    if (on && !(await allowed())) return;
    if (!prayer?.prefs) return openSheet("ville");
    applyPrayer({ ...prayer.prefs, enabled: on });
  };

  const pickCity = (city: City) => {
    closeSheet();
    const old = prayer?.prefs ?? null;
    applyPrayer(withCity(city, old, old ? old.enabled : status === "subscribed"));
  };

  const test = async () => {
    if (!(await allowed())) return;
    setTesting(true);
    try {
      const res = await fetch("/api/push/test", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      setNote(res.ok ? { text: "Envoyée. Elle arrive dans quelques secondes." } : { text: data.error ?? "Erreur. Réessaie.", bad: true });
    } catch {
      setNote({ text: "Pas de connexion internet. Réessaie.", bad: true });
    }
    setTesting(false);
  };

  const p = prayer?.prefs;
  return (
    <div className="flex w-full flex-col gap-3 px-4 pb-4 pt-3 text-white">
      <header className="flex items-center gap-3">
        <BackButton fallback="/account" />
        <h1 className="text-lg font-bold">Notifications</h1>
      </header>

      {status !== "subscribed" && <PushPermission status={status} error={pushError} onEnable={() => void enable()} />}

      {!daily || !prayer ? (
        !note && <p className="text-sm text-white/60">Chargement…</p>
      ) : (
        <>
          <section className={`${CARD} p-4`}>
            <div className="flex items-center gap-3">
              <Icon e="🕌" className="h-7 w-7 text-moon" />
              <div className="min-w-0 flex-1">
                <h2 className="font-bold">Prières</h2>
                <p className="text-xs text-white/70">Un rappel à chaque prière, même app fermée</p>
              </div>
              <Switch label="Rappels de prière" checked={!!p?.enabled} onChange={(v) => void togglePrayers(v)} />
            </div>
            <button type="button" onClick={() => openSheet("ville")} className="mt-3 flex min-h-12 w-full items-center gap-2 rounded-2xl bg-white/[0.06] px-3 text-left">
              <Icon e="📍" className="h-5 w-5 text-moon" />
              <span className="flex-1 text-sm font-semibold">{p ? p.city : "Choisir ma ville"}</span>
              <Chevron />
            </button>
            {p && (
              <>
                <div className="mt-2 grid grid-cols-5 gap-1.5">
                  {PRAYERS.map((name) => {
                    const on = p.prayers.includes(name);
                    const at = prayer.today?.find((t) => t.name === name)?.at;
                    return (
                      <button
                        key={name}
                        type="button"
                        aria-pressed={on}
                        onClick={() => applyPrayer({ ...p, prayers: PRAYERS.filter((x) => (x === name ? !on : p.prayers.includes(x))) })}
                        className={`flex min-h-16 flex-col items-center justify-center rounded-2xl border text-xs transition ${on ? "border-transparent bg-raised text-white ring-1 ring-moon/60" : "border-transparent bg-white/[0.04] text-white/60"}`}
                      >
                        <span className="text-sm font-bold tabular-nums">{at ? formatTime(at, p.timezone) : "…"}</span>
                        <span>{name}</span>
                        <Icon e={on ? "🔔" : "🔕"} className="mt-1 h-4 w-4" weight={on ? "fill" : "regular"} />
                      </button>
                    );
                  })}
                </div>
                <label className="mt-3 flex items-center justify-between gap-3 text-sm">
                  Me prévenir
                  <select id="prayer-lead" value={p.lead} onChange={(e) => applyPrayer({ ...p, lead: Number(e.target.value) })} className={INPUT}>
                    {LEADS.map((l) => (
                      <option key={l} value={l} className="bg-card">{l ? `${l} min avant` : "à l'heure pile"}</option>
                    ))}
                  </select>
                </label>
              </>
            )}
          </section>

          <section className={`${CARD} p-4`}>
            <div className="flex items-center gap-3">
              <Icon e="⏰" className="h-7 w-7 text-moon" />
              <div className="min-w-0 flex-1">
                <h2 className="font-bold">Actions du jour</h2>
                <p className="text-xs text-white/70">Un rappel par jour, à ton heure</p>
              </div>
              <Switch label="Rappel quotidien" checked={daily.enabled} onChange={(v) => void changeDaily({ enabled: v })} />
            </div>
            <label className="mt-3 flex items-center justify-between gap-3 text-sm">
              Heure du rappel
              <input id="daily-checkin-time" type="time" value={daily.time} onChange={(e) => void changeDaily({ time: e.target.value })} className={INPUT} />
            </label>
          </section>

          <button type="button" onClick={() => void test()} disabled={testing} className={BTN_SOFT}>{testing ? "Envoi…" : "Envoyer une notification de test"}</button>

          <Fold title="Plus de réglages" icon="⚙️">
            <div className="space-y-4 text-sm">
              {p && (
                <>
                  <label className="block text-white/80">
                    Calcul des horaires
                    <select id="prayer-method" value={p.method} onChange={(e) => applyPrayer({ ...p, method: Number(e.target.value) })} className={`${INPUT} mt-1 w-full`}>
                      {Object.entries(METHODS).map(([id, label]) => <option key={id} value={id} className="bg-card">{label}</option>)}
                    </select>
                    <span className="mt-1 block text-xs text-white/60">Si les heures ne sont pas celles de ta mosquée, essaie un autre calcul.</span>
                  </label>
                  <label className="block text-white/80">
                    École pour Asr
                    <select id="prayer-school" value={p.school} onChange={(e) => applyPrayer({ ...p, school: Number(e.target.value) })} className={`${INPUT} mt-1 w-full`}>
                      <option value={0} className="bg-card">Malikite, chaféite, hanbalite</option>
                      <option value={1} className="bg-card">Hanafite</option>
                    </select>
                  </label>
                </>
              )}
              <div>
                <p className="text-white/80">Heures calmes pour le rappel des actions</p>
                <div className="mt-1 flex items-center gap-2">
                  <input aria-label="Début des heures calmes" type="time" value={daily.quietStart} onChange={(e) => void changeDaily({ quietStart: e.target.value })} className={`${INPUT} min-w-0 flex-1`} />
                  <span>à</span>
                  <input aria-label="Fin des heures calmes" type="time" value={daily.quietEnd} onChange={(e) => void changeDaily({ quietEnd: e.target.value })} className={`${INPUT} min-w-0 flex-1`} />
                </div>
                <p className="mt-1 text-xs text-white/60">Un rappel qui tombe dans ces heures arrive juste après. Les prières ne sont pas concernées.</p>
              </div>
            </div>
          </Fold>
        </>
      )}

      {note && (
        <p role={note.bad ? "alert" : "status"} className={`fixed bottom-20 left-1/2 z-[60] w-max max-w-[90vw] -translate-x-1/2 rounded-2xl px-4 py-2 text-center text-sm font-semibold shadow-lg ${note.bad ? "bg-amber-300 text-amber-950" : "bg-emerald-400 text-emerald-950"}`}>
          {note.text}
        </p>
      )}
      {sheet === "ville" && <CityPicker onPick={pickCity} onClose={() => closeSheet()} />}
    </div>
  );
}
