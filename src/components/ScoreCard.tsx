import { CARD } from "@/components/ui";

/** Trois niveaux, avec ce que ça veut dire pour la personne. */
const LEVELS = [
  { max: 33, name: "Légère", tone: "text-emerald-300", text: "L'habitude est là, mais elle n'a pas pris toute la place. C'est le meilleur moment pour l'arrêter." },
  { max: 66, name: "Installée", tone: "text-moon", text: "L'habitude revient souvent. Avec un cadre clair chaque jour, tu peux reprendre la main." },
  { max: 100, name: "Forte", tone: "text-red-300", text: "L'habitude est bien ancrée. La volonté seule suffit rarement : un plan et une aide au bon moment changent tout." },
] as const;

/** Le score du quiz : ce qu'il mesure, où la personne se situe, et pourquoi. */
export default function ScoreCard({ score, reasons }: { score: number; reasons: string[] }) {
  const at = LEVELS.findIndex((l) => score <= l.max);
  const level = LEVELS[at];
  return (
    <section className={`${CARD} px-4 py-4`}>
      <h2 className="text-sm text-white/75">L&apos;emprise de l&apos;habitude sur toi</h2>
      <p className="mt-1 flex items-baseline gap-2.5">
        <span className={`text-[34px] font-bold leading-none tracking-tight ${level.tone}`}>{level.name}</span>
        <span className="text-sm tabular-nums text-white/75">{score} sur 100</span>
      </p>

      <div className="mt-9" role="img" aria-label={`Ton score est de ${score} sur 100, niveau ${level.name.toLowerCase()}`}>
        <div className="relative">
          <span
            className="absolute -top-7 -translate-x-1/2 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-ink"
            style={{ left: `clamp(18px, ${score}%, calc(100% - 18px))` }}
          >
            Toi
          </span>
          <div className="flex gap-1">
            {["bg-emerald-400", "bg-moon", "bg-red-400"].map((bg, i) => (
              <span key={bg} className={`h-2.5 flex-1 rounded-full ${bg} ${i === at ? "" : "opacity-30"}`} />
            ))}
          </div>
          <span className="absolute -top-1 h-[18px] w-1 -translate-x-1/2 rounded-full bg-white ring-2 ring-card" style={{ left: `${Math.min(99, Math.max(1, score))}%` }} />
        </div>
        <div className="mt-2 flex text-xs">
          {LEVELS.map((l, i) => (
            <span key={l.name} className={`flex-1 text-center ${i === at ? "font-semibold text-white" : "text-white/60"}`}>{l.name}</span>
          ))}
        </div>
      </div>

      <p className="mt-4 text-[15px] leading-relaxed">{level.text}</p>

      {reasons.length > 0 && (
        <>
          <h3 className="mb-1.5 mt-4 text-sm font-semibold">Ce qui compte dans ton score</h3>
          <ul className="space-y-1.5 text-sm leading-snug text-white/85">
            {reasons.map((r) => (
              <li key={r} className="flex gap-2.5">
                <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-moon" aria-hidden />
                {r}
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="mt-4 rounded-2xl bg-raised px-4 py-3.5">
        <h3 className="text-sm font-semibold">Et les autres ?</h3>
        <p className="mt-1 text-sm leading-relaxed text-white/85">
          Personne n&apos;est sans péché. Le Prophète ﷺ a dit : «&nbsp;Tous les fils d&apos;Adam commettent des fautes, et les
          meilleurs d&apos;entre eux sont ceux qui se repentent.&nbsp;»
        </p>
        <p className="mt-1.5 text-xs text-white/60">At-Tirmidhi, 2499</p>
      </div>
    </section>
  );
}
