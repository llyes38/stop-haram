/** Début de la série de jours sans rechute. Le nombre de jours se calcule dans `counters.ts`. */

import { completeOnboarding, isOnboardingComplete } from "@/lib/authState";
import { getStreakStart, STREAK_START_KEY } from "@/lib/counters";
import { getUser } from "@/lib/storage";

const DAY_MS = 86_400_000;

/** Démarre une série si aucune n'existe (ou reprend l'ancien compteur de jours). */
export function refreshStreak(): void {
  if (typeof window === "undefined") return;
  if (getStreakStart() === null) {
    const known = getUser()?.streakDays ?? parseInt(window.localStorage.getItem("days_clean") ?? "0", 10);
    const start = Date.now() - (Number.isFinite(known) ? Math.max(0, known) : 0) * DAY_MS;
    window.localStorage.setItem(STREAK_START_KEY, new Date(start).toISOString());
  }
  if (!isOnboardingComplete()) completeOnboarding();
}

/** Remet la série à zéro, à partir de maintenant. */
export function restartStreak(): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STREAK_START_KEY, new Date().toISOString());
}
