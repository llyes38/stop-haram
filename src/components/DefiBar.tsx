"use client";

import Moon from "@/components/Moon";
import { DEFI_DAYS } from "@/lib/counters";

/** Les 30 jours du défi. Un jour validé allume sa lune, un jour manqué porte un point rouge, aujourd'hui est entouré. */
export default function DefiBar({ day, status, big }: { day: number; status: Record<number, "validated" | "failed">; big?: boolean }) {
  const label = `Défi 30 jours : ${Object.values(status).filter((s) => s === "validated").length} jours validés`;
  return (
    <div className={`grid ${big ? "grid-cols-10 gap-x-1.5 gap-y-2.5" : "grid-cols-[repeat(30,minmax(0,1fr))] gap-[3px]"}`} role="img" aria-label={label}>
      {Array.from({ length: DEFI_DAYS }, (_, i) => {
        const d = i + 1;
        const done = status[d] === "validated";
        const missed = !done && (status[d] === "failed" || d < day);
        if (!big) {
          return <span key={d} className={`h-1.5 rounded-full ${done ? "bg-moon" : d === day ? "bg-white" : missed ? "bg-red-400/70" : "bg-white/15"}`} />;
        }
        return (
          <span key={d} className="flex flex-col items-center gap-1">
            <span className={`relative flex aspect-square w-full max-w-8 items-center justify-center rounded-full ${d === day ? "ring-2 ring-white ring-offset-2 ring-offset-card" : ""}`}>
              {done ? <Moon part={d / DEFI_DAYS} className="h-full w-full" /> : <span className="h-full w-full rounded-full bg-white/[0.07]" />}
              {missed && <span className="absolute h-1.5 w-1.5 rounded-full bg-red-400" />}
            </span>
            <span className={`text-[11px] leading-none tabular-nums ${d === day ? "font-bold text-white" : "text-white/60"}`}>{d}</span>
          </span>
        );
      })}
    </div>
  );
}
