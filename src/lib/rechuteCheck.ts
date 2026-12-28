/**
 * Série de jours sans rechute, calculée depuis la date de début de la série.
 * Elle reste donc juste même si l'app n'est pas ouverte tous les jours.
 */

import { completeOnboarding } from "@/lib/authState";
import { getUser, saveUser } from "@/lib/storage";

const DAYS_CLEAN_KEY = "days_clean";
const STREAK_START_KEY = "last_streak_start_iso";
const DAY_MS = 86_400_000;

function readStart(): number | null {
  const time = Date.parse(window.localStorage.getItem(STREAK_START_KEY) ?? "");
  return Number.isFinite(time) ? time : null;
}

/** Met à jour la série affichée. Démarre une série si aucune n'existe. */
export function refreshStreak(): void {
  if (typeof window === "undefined") return;
  const user = getUser();
  let start = readStart();
  if (start === null) {
    const known = user?.streakDays ?? parseInt(window.localStorage.getItem(DAYS_CLEAN_KEY) ?? "0", 10);
    start = Date.now() - (Number.isFinite(known) ? Math.max(0, known) : 0) * DAY_MS;
    window.localStorage.setItem(STREAK_START_KEY, new Date(start).toISOString());
  }
  const days = Math.max(0, Math.floor((Date.now() - start) / DAY_MS));
  if (window.localStorage.getItem(DAYS_CLEAN_KEY) !== String(days)) {
    window.localStorage.setItem(DAYS_CLEAN_KEY, String(days));
  }
  if (user && user.streakDays !== days) saveUser({ ...user, streakDays: days });
  completeOnboarding();
}

/** Remet la série à zéro, à partir de maintenant. */
export function restartStreak(): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STREAK_START_KEY, new Date().toISOString());
  window.localStorage.setItem(DAYS_CLEAN_KEY, "0");
  const user = getUser();
  if (user) saveUser({ ...user, streakDays: 0 });
}
