/** Accès à l'app, décidé par le serveur. Copie locale pour l'ouverture hors connexion. */
export type Access = {
  active: boolean;
  source: "subscription" | "gift" | null;
  plan: "monthly" | "annual" | null;
  endsAt: string | null;
  cancelAtPeriodEnd: boolean;
  paymentIssue: boolean;
};

export const NO_ACCESS: Access = {
  active: false,
  source: null,
  plan: null,
  endsAt: null,
  cancelAtPeriodEnd: false,
  paymentIssue: false,
};

const KEY = "sh_access";
const OFFLINE_DAYS = 7;

type Cached = { userId: string; access: Access; checkedAt: number };

export function readCachedAccess(userId: string): Access | null {
  try {
    const c = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as Cached | null;
    if (!c || c.userId !== userId) return null;
    if (Date.now() - c.checkedAt > OFFLINE_DAYS * 86_400_000) return null;
    if (c.access.source === "gift" && c.access.endsAt && Date.parse(c.access.endsAt) < Date.now()) return null;
    return c.access;
  } catch {
    return null;
  }
}

export function cacheAccess(userId: string, access: Access): void {
  window.localStorage.setItem(KEY, JSON.stringify({ userId, access, checkedAt: Date.now() }));
}

export function clearCachedAccess(): void {
  window.localStorage.removeItem(KEY);
}

/** Pour les pages du parcours : le visiteur a-t-il déjà accès à l'app ? */
export function hasLocalAccess(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const c = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as Cached | null;
    return !!c && readCachedAccess(c.userId)?.active === true;
  } catch {
    return false;
  }
}
