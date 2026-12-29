"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Star } from "@phosphor-icons/react";
import { usePathname } from "next/navigation";
import { getTotalPoints } from "@/lib/pointsGratitude";

export default function PointsBadge() {
  const pathname = usePathname();
  const [points, setPoints] = useState(0);

  useEffect(() => {
    const refresh = () => setPoints(getTotalPoints());
    refresh();
    window.addEventListener("stopharam-points-updated", refresh);
    return () => window.removeEventListener("stopharam-points-updated", refresh);
  }, [pathname]);

  return (
    <Link
      href="/parcours?tab=progres"
      className="inline-flex min-h-9 w-fit items-center gap-1.5 rounded-full bg-[#0d1526]/60 pl-2.5 pr-3 text-moon active:bg-raised transition-colors"
      aria-label={`${points} points de gratitude, voir le détail`}
      title="Points de gratitude"
    >
      <Star className="h-4 w-4" weight="fill" aria-hidden />
      <span className="text-sm font-semibold tabular-nums">{points}</span>
      <span className="text-xs text-moon/80">pts</span>
    </Link>
  );
}
