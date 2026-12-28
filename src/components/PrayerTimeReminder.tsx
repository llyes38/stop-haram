"use client";

import { useEffect, useRef } from "react";
import {
  getPrayerSettings,
  getNextPrayerFromTimings,
  minutesUntil,
  wasRemindedToday,
  setRemindedToday,
  type Timings,
} from "@/lib/prayerReminder";
import { showLocalNotification } from "@/lib/pushClient";

const REMIND_MINUTES = 5; // Rappel X min avant l'heure de prière
const CHECK_INTERVAL_MS = 30_000; // Vérifier toutes les 30 s

/** Prévient avant la prochaine prière, quand l'app est ouverte. */
export default function PrayerTimeReminder() {
  const timingsRef = useRef<Timings | null>(null);

  const fetchTimings = () => {
    const settings = getPrayerSettings();
    if (!settings) return;
    const params = new URLSearchParams({
      city: settings.city,
      country: settings.country,
      method: window.localStorage.getItem("stopharam_prayer_method") ?? "3",
      school: window.localStorage.getItem("stopharam_school") ?? "0",
    });
    fetch(`/api/prayer-times?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { timings?: Timings } | null) => {
        if (data?.timings) timingsRef.current = data.timings;
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (typeof window === "undefined") return;

    fetchTimings();

    const onVisible = () => {
      if (document.visibilityState === "visible") fetchTimings();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("storage", onVisible);

    const checkPrayer = () => {
      const timings = timingsRef.current;
      if (!timings) return;

      const next = getNextPrayerFromTimings(timings);
      if (!next) return;

      const mins = minutesUntil(next.time);
      if (mins == null || mins < 0 || mins > REMIND_MINUTES) return;
      if (wasRemindedToday(next.name)) return;

      setRemindedToday(next.name);

      if (navigator.vibrate) {
        navigator.vibrate([200, 100, 200]);
      }

      void showLocalNotification(
        "StopHaram — Prière",
        `Prochaine prière : ${next.name} dans ${mins} min (${next.time}).`
      );
    };

    const id = setInterval(checkPrayer, CHECK_INTERVAL_MS);
    checkPrayer();

    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("storage", onVisible);
    };
  }, []);

  return null;
}
