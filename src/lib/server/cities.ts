import data from "@/data/villes.json";

/** Villes de GeoNames (CC BY 4.0), les plus peuplées d'abord. Aucun service extérieur n'est appelé. */
export type City = { city: string; country: string; countryName: string; lat: number; lon: number; timezone: string };

type Row = [string, string, number, number, number];
const { zones, villes } = data as unknown as { zones: string[]; villes: Row[] };
const countries = new Intl.DisplayNames(["fr"], { type: "region" });

const plain = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\bst\b/g, "saint").replace(/[^a-z0-9|]+/g, " ").trim();
let names: string[][] | null = null;

const toCity = ([name, country, lat, lon, zone]: Row): City => ({
  city: name.split("|")[0],
  country,
  countryName: countries.of(country) ?? country,
  lat,
  lon,
  timezone: zones[zone],
});

export function searchCities(query: string, max = 6): City[] {
  const q = plain(query);
  if (q.length < 2) return [];
  names ??= villes.map((v) => plain(v[0]).split("|"));
  const exact: Row[] = [];
  const starts: Row[] = [];
  names.forEach((all, i) => {
    if (all.includes(q)) exact.push(villes[i]);
    else if (starts.length < max && all.some((n) => n.startsWith(q))) starts.push(villes[i]);
  });
  return [...exact, ...starts].slice(0, max).map(toCity);
}

/** Ville connue la plus proche d'une position. */
export function nearestCity(lat: number, lon: number): City {
  const k = Math.cos((lat * Math.PI) / 180);
  let best = villes[0];
  let min = Infinity;
  for (const v of villes) {
    const dLon = ((v[3] - lon + 540) % 360) - 180;
    const d = (v[2] - lat) ** 2 + (dLon * k) ** 2;
    if (d < min) [min, best] = [d, v];
  }
  return toCity(best);
}
