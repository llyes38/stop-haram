"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { isSynced } from "@/lib/cloudSync";
import { todayKey } from "@/lib/date";
import { getFoisTarget, getDhikrFoisCount } from "@/lib/dhikrFoisCount";
import { getCompletedActionTitlesForToday } from "@/lib/dailyActions";
import { getDayNumber, getUser } from "@/lib/storage";

/**
 * Source unique des compteurs. Rien n'est recopié ailleurs : la série se calcule
 * depuis sa date de début, le jour du défi depuis la date de début du défi.
 */

export const STREAK_START_KEY = "last_streak_start_iso";
const DAY_MS = 86_400_000;

export const DEFI_DAYS = 30;

export function getStreakStart(): number | null {
  if (typeof window === "undefined") return null;
  const time = Date.parse(window.localStorage.getItem(STREAK_START_KEY) ?? "");
  return Number.isFinite(time) ? time : null;
}

/** Temps écoulé sans rechute. */
export function getStreakMs(): number {
  const start = getStreakStart();
  return start === null ? 0 : Math.max(0, Date.now() - start);
}

/** Jours complets (24 h) sans rechute. */
export const getStreakDays = () => Math.floor(getStreakMs() / DAY_MS);

export const formatStreak = (days: number) => (days === 0 ? "Jour 0" : `${days} jour${days > 1 ? "s" : ""}`);

/** Jour du défi : 0 s'il n'a pas commencé, plus de 30 une fois terminé. Change à minuit. */
export const getDefiDay = () => getDayNumber(getUser()?.startDateISO ?? "");

const MATIN = "Invocations du matin";
const SOIR = "Invocations avant de dormir";
const doneToday = (key: string) => window.localStorage.getItem(key) === todayKey();

/** Une action est-elle faite aujourd'hui ? Même règle sur tous les écrans. */
export function isActionDoneToday(title: string, desc?: string): boolean {
  if (title === MATIN) return doneToday("dhikr_matin_done");
  if (title === SOIR) return doneToday("dhikr_soir_done");
  if (getCompletedActionTitlesForToday().includes(title)) return true;
  const target = getFoisTarget(title, desc);
  if (target !== null) return getDhikrFoisCount(title) >= target;
  return /dhikr|invocation/i.test(title) && doneToday("dhikr_matin_done");
}

/** Journée validée : toutes les actions personnalisées (les invocations communes sont en plus). */
export function isDayDone(items: { title: string; desc?: string }[]): boolean {
  const own = items.filter((i) => i.title !== MATIN && i.title !== SOIR);
  return own.length > 0 && own.every((i) => isActionDoneToday(i.title, i.desc));
}

/** Temps sans rechute, à la seconde. */
export function useStreakMs(): number {
  const [ms, setMs] = useState(getStreakMs);
  useEffect(() => {
    const tick = () => setMs(getStreakMs());
    tick();
    const timer = setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  return ms;
}

function watch(onChange: () => void) {
  const timer = setInterval(onChange, 1000);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onChange);
  };
}

/** Jours sans rechute, toujours à jour. */
export const useStreakDays = () => useSyncExternalStore(watch, getStreakDays, () => 0);

let otherTabChanges = 0;

function watchDay(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key !== null && !isSynced(e.key)) return;
    otherTabChanges++;
    onChange();
  };
  const stop = watch(onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    stop();
    window.removeEventListener("storage", onStorage);
  };
}

/** Change à minuit et quand l'app est utilisée dans un autre onglet : les écrans se relisent. */
export const useDayVersion = () =>
  useSyncExternalStore(watchDay, () => `${todayKey()}#${otherTabChanges}`, () => "");
