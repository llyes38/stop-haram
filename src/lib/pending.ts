/** Ce qui attend la connexion : un paiement tout juste fait, ou un cadeau reçu par lien. */
const SESSION_KEY = "stopharam_pending_session";
const GIFT_KEY = "stopharam_pending_gift_code";

const read = (key: string) => (typeof window === "undefined" ? null : window.localStorage.getItem(key));

export const getPendingSession = () => read(SESSION_KEY);
export const setPendingSession = (id: string) => window.localStorage.setItem(SESSION_KEY, id);
export const getPendingGift = () => read(GIFT_KEY);
export const setPendingGift = (code: string) => window.localStorage.setItem(GIFT_KEY, code);

export function clearPending(): void {
  window.localStorage.removeItem(SESSION_KEY);
  window.localStorage.removeItem(GIFT_KEY);
}
