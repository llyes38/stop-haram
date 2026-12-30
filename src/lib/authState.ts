import { clearDecouverteSeen } from "@/lib/decouverteStorage";
import { resetTemptationStats } from "@/lib/temptationStats";
import { clearDefiDaysStatus } from "@/lib/defiDaysStatus";

export interface StopharamState {
  onboardingComplete: boolean;
  lastRoute?: string;
  startDate?: string;
  dayCount?: number;
  relapse?: boolean;
}

export interface StopharamProfile {
  name: string;
  selectedSins?: string[];
  [key: string]: unknown;
}

const STATE_KEY = "stopharam_state";
const PROFILE_KEY = "stopharam_profile";

export function getState(): StopharamState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STATE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StopharamState;
  } catch {
    return null;
  }
}

export function setState(state: StopharamState): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STATE_KEY, JSON.stringify(state));
}

export function updateLastRoute(path: string): void {
  const state = getState() ?? { onboardingComplete: false };
  setState({ ...state, lastRoute: path });
}

export function getProfile(): StopharamProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StopharamProfile;
  } catch {
    return null;
  }
}

export function setProfile(profile: StopharamProfile): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

export function isOnboardingComplete(): boolean {
  const state = getState();
  return state?.onboardingComplete === true;
}

export function resetOnboarding(): void {
  if (typeof window !== "undefined") {
    clearDecouverteSeen();
    resetTemptationStats();
    clearDefiDaysStatus();
  }
  setState({
    onboardingComplete: false,
    lastRoute: undefined,
    startDate: undefined,
    dayCount: 0,
    relapse: undefined,
  });
  setProfile({ name: "" });
}

export function completeOnboarding(): void {
  const state = getState() ?? { onboardingComplete: false };
  setState({ ...state, onboardingComplete: true });
}

/** Ouvertes à tous : découverte de l'app avant l'abonnement. L'aide d'urgence reste toujours accessible. */
const PARCOURS_ROUTES = [
  "/profile",
  "/quiz",
  "/analysis",
  "/symptoms",
  "/awareness",
  "/onboarding",
  "/testimonials",
  "/objectives",
  "/plan",
  "/offer",
  "/checkout",
  "/summary",
  "/urgence",
];

/** Ouvertes à tous, y compris aux personnes abonnées. */
const FREE_ROUTES = [
  "/login",
  "/auth",
  "/success",
  "/recuperer-lien-cadeau",
  "/invitation",
  "/cgu",
  "/confidentialite",
  "/mentions-legales",
  "/logo",
];

const matches = (pathname: string, routes: string[]) =>
  routes.some((r) => pathname === r || pathname.startsWith(r + "/"));

export const isParcoursRoute = (pathname: string) => matches(pathname, PARCOURS_ROUTES);
export const isFreeRoute = (pathname: string) => matches(pathname, FREE_ROUTES);
export const isStartRoute = (pathname: string) => pathname === "/" || matches(pathname, ["/start"]);

/** Le quiz a-t-il été rempli ? (réponses enregistrées avec le plan) */
export function hasQuizData(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const user = JSON.parse(window.localStorage.getItem("stopharam_user") ?? "null");
    return !!user?.answers && !!user?.plan?.days?.length;
  } catch {
    return false;
  }
}

/** Première page à montrer à une personne qui a accès à l'app. */
export const appEntry = () => (hasQuizData() ? "/home" : "/profile");
