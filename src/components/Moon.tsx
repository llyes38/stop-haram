/** La lune du défi : elle se remplit avec les jours tenus. part va de 0 (fin croissant) à 1 (pleine lune). */
export default function Moon({ part, className = "" }: { part: number; className?: string }) {
  const f = Math.min(1, Math.max(0.07, part));
  const rx = Math.abs(1 - 2 * f) * 50;
  const lit = `M50 0A50 50 0 0 1 50 100A${rx} 50 0 0 ${f < 0.5 ? 0 : 1} 50 0Z`;
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <g transform="rotate(-24 50 50)">
        <circle cx="50" cy="50" r="50" className="fill-moon/[0.07]" />
        <path d={lit} className="fill-moon" />
      </g>
    </svg>
  );
}
