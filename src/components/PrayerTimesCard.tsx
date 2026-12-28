"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BTN, BTN_SOFT } from "@/components/ui";
import { formatTime } from "@/lib/prayer";
import { loadPrayers, type PrayerData } from "@/lib/prayersApi";

/** Heures de prière du jour, calculées comme les notifications. */
export default function PrayerTimesCard() {
  const router = useRouter();
  const [data, setData] = useState<PrayerData | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    loadPrayers().then(setData, (e: Error) => setError(e.message));
  }, []);

  const settings = () => router.replace("/settings/notifications");
  if (error) return <p role="alert" className="py-4 text-sm text-amber-200">{error}</p>;
  if (!data) return <p className="py-4 text-sm text-white/60">Chargement…</p>;
  if (!data.prefs || !data.today) {
    return (
      <>
        <p className="mb-4 text-sm text-white/80">Choisis ta ville pour voir les horaires et recevoir un rappel à chaque prière.</p>
        <button type="button" onClick={settings} className={BTN}>Choisir ma ville</button>
      </>
    );
  }
  const { city, timezone, enabled } = data.prefs;
  const next = data.today.find((t) => Date.parse(t.at) > Date.now());
  return (
    <>
      <p className="mb-2 text-sm text-white/70">Aujourd&apos;hui à {city}</p>
      <ul className="mb-4 space-y-1.5">
        {data.today.map((t) => (
          <li key={t.name} className={`flex min-h-11 items-center justify-between rounded-2xl px-4 ${t === next ? "border border-emerald-400/50 bg-emerald-500/25" : "bg-white/[0.06]"}`}>
            <span className="font-medium">{t.name}{t === next && <span className="ml-2 text-xs text-emerald-200">prochaine</span>}</span>
            <span className="text-lg font-bold tabular-nums">{formatTime(t.at, timezone)}</span>
          </li>
        ))}
      </ul>
      <button type="button" onClick={settings} className={enabled ? BTN_SOFT : BTN}>{enabled ? "Régler les rappels" : "Recevoir un rappel à chaque prière"}</button>
    </>
  );
}
