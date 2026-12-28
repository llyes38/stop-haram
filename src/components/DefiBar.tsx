"use client";

import { DEFI_DAYS } from "@/lib/counters";

/** Les 30 jours du défi : vert = validé, rouge = manqué, blanc = aujourd'hui. */
export default function DefiBar({ day, status, big }: { day: number; status: Record<number, "validated" | "failed">; big?: boolean }) {
  return (
    <div className={`grid ${big ? "grid-cols-10 gap-1.5" : "grid-cols-[repeat(30,minmax(0,1fr))] gap-[3px]"}`} role="img" aria-label={`Défi 30 jours : ${Object.values(status).filter((s) => s === "validated").length} jours validés`}>
      {Array.from({ length: DEFI_DAYS }, (_, i) => {
        const d = i + 1;
        const done = status[d] === "validated";
        const missed = !done && (status[d] === "failed" || d < day);
        const color = done ? "bg-emerald-400 text-emerald-950" : missed ? "bg-red-400/60 text-white" : d === day ? "bg-white text-emerald-950" : "bg-white/12 text-white/60";
        return (
          <span key={d} className={`${color} ${big ? "flex h-7 items-center justify-center rounded-lg text-xs font-bold" : "h-2 rounded-full"}`}>
            {big && (done ? "✓" : d)}
          </span>
        );
      })}
    </div>
  );
}
