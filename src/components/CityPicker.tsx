"use client";

import { useEffect, useState } from "react";
import { BTN_SOFT, Sheet } from "@/components/ui";
import { cityHere, searchCity, type City } from "@/lib/prayersApi";

export default function CityPicker({ onPick, onClose }: { onPick: (city: City) => void; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [cities, setCities] = useState<City[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    if (query.trim().length < 2) return setCities(null);
    let old = false;
    const id = setTimeout(() => {
      searchCity(query).then(
        (found) => !old && setCities(found),
        (e: Error) => !old && setError(e.message)
      );
    }, 250);
    return () => {
      old = true;
      clearTimeout(id);
    };
  }, [query]);

  const locate = async () => {
    setBusy(true);
    setError(null);
    try {
      onPick(await cityHere());
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <Sheet title="Ma ville" onClose={onClose}>
      <button type="button" onClick={() => void locate()} disabled={busy} className={`${BTN_SOFT} mb-3 !min-h-12`}>
        {busy ? "Recherche…" : "📍 Utiliser ma position"}
      </button>
      <input
        type="search"
        aria-label="Nom de la ville"
        placeholder="Ou écris le nom de ta ville"
        autoComplete="off"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="w-full rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-base text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
      />
      {error && <p role="alert" className="mt-3 text-sm text-amber-200">{error}</p>}
      <ul className="mt-3 min-h-[200px] space-y-1.5">
        {cities?.map((c) => (
          <li key={`${c.city}${c.lat}${c.lon}`}>
            <button type="button" onClick={() => onPick(c)} className="flex min-h-12 w-full items-center justify-between rounded-2xl bg-white/[0.06] px-4 text-left active:bg-white/15">
              <span className="font-medium">{c.city}</span>
              <span className="text-sm text-white/60">{c.countryName}</span>
            </button>
          </li>
        ))}
        {cities?.length === 0 && <li className="px-1 text-sm text-white/75">Ville introuvable. Essaie une ville proche.</li>}
      </ul>
      <p className="mt-2 text-center text-[11px] text-white/45">Liste des villes : GeoNames</p>
    </Sheet>
  );
}
