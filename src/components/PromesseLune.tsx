"use client";

import { useEffect, useState } from "react";
import Moon from "@/components/Moon";
import { DEFI_DAYS } from "@/lib/counters";

/** Le défi rejoué en quelques secondes : de 1 à 30, un jour à la fois. Sans animation si le téléphone le demande. */
export function useDefiRejoue() {
  const [day, setDay] = useState(1);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDay(DEFI_DAYS);
      return;
    }
    const start = performance.now() + 500;
    let frame = requestAnimationFrame(function tick(now) {
      const t = Math.min(1, Math.max(0, (now - start) / 3200));
      setDay(1 + (DEFI_DAYS - 1) * (1 - (1 - t) ** 2));
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  return day;
}

/** La lune du haut : elle se remplit et s'allume avec les jours. */
export function LuneDefi({ day, className = "" }: { day: number; className?: string }) {
  const part = day / DEFI_DAYS;
  return (
    <div className={className} style={{ filter: `drop-shadow(0 0 ${20 + part * 50}px rgba(247,232,192,${0.12 + part * 0.33}))` }}>
      <Moon part={part} className="moon-rise h-full w-full" />
    </div>
  );
}

/** Les 30 jours, qui s'allument en même temps que la lune. */
export function JoursDefi({ day }: { day: number }) {
  return (
    <div aria-hidden>
      <div className="grid grid-cols-[repeat(30,minmax(0,1fr))] gap-[3px]">
        {Array.from({ length: DEFI_DAYS }, (_, i) => (
          <span key={i} className={`h-1.5 rounded-full transition-colors duration-300 ${i < Math.floor(day) ? "bg-moon" : "bg-white/15"}`} />
        ))}
      </div>
      <p className="mt-2 flex justify-between text-xs tabular-nums text-white/70">
        <span>Jour {Math.floor(day)}</span>
        <span>Ton objectif : {DEFI_DAYS} jours</span>
      </p>
    </div>
  );
}
