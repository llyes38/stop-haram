import { CalculationMethod, CalculationParameters, Coordinates, HighLatitudeRule, Madhab, PrayerTimes } from "adhan";

/** Heures de prière : le seul calcul de l'app, pour l'affichage et pour les notifications. */
export const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
export type Prayer = (typeof PRAYERS)[number];

export const LEADS = [0, 5, 10, 15, 30] as const;

/** Mêmes numéros que ceux déjà enregistrés sur les téléphones. */
export const METHODS: Record<number, string> = {
  3: "Ligue islamique mondiale (18° / 17°)",
  12: "Musulmans de France, ex-UOIF (12°)",
  19: "Algérie",
  21: "Maroc",
  18: "Tunisie",
  13: "Turquie (Diyanet)",
  4: "Umm Al-Qura, La Mecque",
  5: "Égypte",
  1: "Karachi",
  2: "Amérique du Nord (ISNA, 15°)",
  8: "Pays du Golfe",
  14: "Russie",
  15: "Moonsighting Committee",
};

export const methodForCountry = (country: string): number =>
  ({ DZ: 19, MA: 21, TN: 18, TR: 13, SA: 4, EG: 5, PK: 1, US: 2, CA: 2, AE: 8, RU: 14 })[country] ?? 3;

export type Place = { city: string; lat: number; lon: number; timezone: string };
export type PrayerPrefs = Place & {
  enabled: boolean;
  method: number;
  school: number;
  prayers: Prayer[];
  lead: number;
};

function params(method: number, school: number): CalculationParameters {
  const angles = (fajr: number, isha: number) => new CalculationParameters("Other", fajr, isha);
  const make: Record<number, () => CalculationParameters> = {
    1: CalculationMethod.Karachi,
    2: CalculationMethod.NorthAmerica,
    3: CalculationMethod.MuslimWorldLeague,
    4: CalculationMethod.UmmAlQura,
    5: CalculationMethod.Egyptian,
    8: () => new CalculationParameters("Other", 19.5, 0, 90),
    12: () => angles(12, 12),
    13: CalculationMethod.Turkey,
    14: () => angles(16, 15),
    15: CalculationMethod.MoonsightingCommittee,
    18: () => angles(18, 18),
    19: () => angles(18, 17),
    21: () => angles(19, 17),
  };
  const p = (make[method] ?? CalculationMethod.MuslimWorldLeague)();
  p.madhab = school === 1 ? Madhab.Hanafi : Madhab.Shafi;
  p.highLatitudeRule = HighLatitudeRule.TwilightAngle;
  return p;
}

/** Date du calendrier (AAAA-MM-JJ) à cet endroit. */
const localDay = (at: Date, timezone: string) => new Intl.DateTimeFormat("sv-SE", { timeZone: timezone }).format(at);

type Settings = Pick<PrayerPrefs, "lat" | "lon" | "timezone" | "method" | "school">;

function timesFor(day: string, s: Settings): { name: Prayer; at: Date }[] {
  const [y, m, d] = day.split("-").map(Number);
  const t = new PrayerTimes(new Coordinates(s.lat, s.lon), new Date(y, m - 1, d), params(s.method, s.school));
  return [t.fajr, t.dhuhr, t.asr, t.maghrib, t.isha]
    .map((at, i) => ({ name: PRAYERS[i], at }))
    .filter((x) => !Number.isNaN(x.at.getTime()));
}

export const timesToday = (s: Settings, now = new Date()) => timesFor(localDay(now, s.timezone), s);

/** Première prière choisie dont l'heure de rappel est après `after`. */
export function nextReminder(p: PrayerPrefs, after: Date): { name: Prayer; at: Date; remindAt: Date } | null {
  for (let i = -1; i <= 2; i++) {
    const day = localDay(new Date(after.getTime() + i * 86_400_000), p.timezone);
    for (const t of timesFor(day, p)) {
      const remindAt = new Date(t.at.getTime() - p.lead * 60_000);
      if (p.prayers.includes(t.name) && remindAt > after) return { ...t, remindAt };
    }
  }
  return null;
}

export const formatTime = (at: Date | string, timezone: string) =>
  new Date(at).toLocaleTimeString("fr-FR", { timeZone: timezone, hour: "2-digit", minute: "2-digit" });
