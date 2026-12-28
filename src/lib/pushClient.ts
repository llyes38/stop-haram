/** Abonnement de cet appareil aux notifications, côté navigateur. */

export function pushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "Notification" in window &&
    "serviceWorker" in navigator &&
    "PushManager" in window
  );
}

/** Sur iPhone, les notifications n'existent que si l'app est ajoutée à l'écran d'accueil. */
export function needsHomeScreen(): boolean {
  if (typeof window === "undefined") return false;
  const isIos =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return isIos && !standalone;
}

function keyBytes(base64: string): Uint8Array<ArrayBuffer> {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function sameKey(current: ArrayBuffer | null | undefined, wanted: Uint8Array): boolean {
  if (!current) return true;
  const bytes = new Uint8Array(current);
  return bytes.length === wanted.length && bytes.every((b, i) => b === wanted[i]);
}

async function currentSubscription(): Promise<PushSubscription | null> {
  const reg = await navigator.serviceWorker.getRegistration("/");
  return (await reg?.pushManager.getSubscription()) ?? null;
}

export async function hasSubscription(): Promise<boolean> {
  return pushSupported() && Notification.permission === "granted" && !!(await currentSubscription());
}

/** Abonne l'appareil et l'enregistre sur le compte. À appeler quand l'autorisation est donnée. */
export async function linkDevice(): Promise<void> {
  const res = await fetch("/api/push/vapid-public");
  const { publicKey } = (await res.json().catch(() => ({}))) as { publicKey?: string };
  if (!res.ok || !publicKey) {
    throw new Error("Les notifications ne sont pas disponibles pour le moment. Réessaie plus tard.");
  }
  const key = keyBytes(publicKey);

  await navigator.serviceWorker.register("/sw.js");
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  // Abonnement fait avec une ancienne clé : le serveur ne pourrait plus lui écrire.
  if (sub && !sameKey(sub.options.applicationServerKey, key)) {
    await sub.unsubscribe();
    sub = null;
  }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });

  const saved = await fetch("/api/push/subscription", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(sub.toJSON()),
  });
  if (!saved.ok) {
    const data = (await saved.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || "L'appareil n'a pas pu être enregistré. Réessaie.");
  }
}

/** Détache l'appareil du compte, pour ne plus recevoir ses rappels après la déconnexion. */
export async function unlinkDevice(): Promise<void> {
  if (!pushSupported()) return;
  try {
    const sub = await currentSubscription();
    if (!sub) return;
    await fetch("/api/push/subscription", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ endpoint: sub.endpoint }),
    });
    await sub.unsubscribe();
  } catch (e) {
    console.warn("[notifications]", e);
  }
}

/** Affiche une notification depuis l'app ouverte. Android n'accepte que le passage par le service worker. */
export async function showLocalNotification(title: string, body: string): Promise<void> {
  if (!pushSupported() || Notification.permission !== "granted") return;
  const reg = await navigator.serviceWorker.getRegistration("/");
  await reg?.showNotification(title, { body, icon: "/icon-192.png", badge: "/badge.png", data: { url: "/home" } });
}
