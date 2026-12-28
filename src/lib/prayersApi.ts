import { PRAYERS, methodForCountry, METHODS, type Prayer, type PrayerPrefs } from "@/lib/prayer";
import type { City } from "@/lib/server/cities";

export type { City };
export type PrayerData = { prefs: PrayerPrefs | null; today: { name: Prayer; at: string }[] | null };

async function call<T>(url: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => {
    throw new Error("Pas de connexion internet. Réessaie.");
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Erreur. Réessaie.");
  return data as T;
}

export const savePrayers = (prefs: PrayerPrefs) => call<PrayerData>("/api/prayers", "PUT", prefs);

export const searchCity = async (q: string) =>
  (await call<{ cities: City[] }>(`/api/cities?q=${encodeURIComponent(q)}`)).cities;

/** Ville la plus proche du téléphone. La position est arrondie à un kilomètre. */
export async function cityHere(): Promise<City> {
  const pos = await new Promise<GeolocationPosition>((ok, fail) => {
    if (!navigator.geolocation) return fail(new Error());
    navigator.geolocation.getCurrentPosition(ok, fail, { timeout: 15_000, maximumAge: 3_600_000 });
  }).catch(() => {
    throw new Error("Position indisponible. Autorise-la, ou écris le nom de ta ville.");
  });
  const round = (n: number) => Math.round(n * 100) / 100;
  return (await call<{ cities: City[] }>("/api/cities", "POST", { lat: round(pos.coords.latitude), lon: round(pos.coords.longitude) })).cities[0];
}

/** Réglages avec une nouvelle ville. Garde les autres choix, s'il y en a. */
export function withCity(city: City, old: PrayerPrefs | null, enabled: boolean): PrayerPrefs {
  const place = { city: city.city, lat: city.lat, lon: city.lon, timezone: city.timezone };
  return old
    ? { ...old, ...place, enabled }
    : { ...place, enabled, method: methodForCountry(city.country), school: 0, prayers: [...PRAYERS], lead: 5 };
}

/** Lit les réglages du compte. Reprend une fois la ville choisie dans l'ancienne version de l'app. */
export async function loadPrayers(): Promise<PrayerData> {
  const data = await call<PrayerData>("/api/prayers");
  const oldCity = localStorage.getItem("stopharam_city")?.trim();
  if (data.prefs || !oldCity) return data;
  const country = localStorage.getItem("stopharam_country")?.trim().toLowerCase();
  const found = (await searchCity(oldCity)).find((c) => !country || c.countryName.toLowerCase() === country);
  if (!found) return data;
  const prefs = withCity(found, null, false);
  const method = Number(localStorage.getItem("stopharam_prayer_method"));
  if (method in METHODS) prefs.method = method;
  prefs.school = localStorage.getItem("stopharam_school") === "1" ? 1 : 0;
  return savePrayers(prefs);
}
