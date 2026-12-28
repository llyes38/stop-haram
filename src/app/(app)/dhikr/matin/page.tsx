"use client";

import DhikrSteps from "@/components/DhikrSteps";
import { dhikrMatin } from "@/lib/dhikr";
import { DHIKR_MATIN_TARGETS, getDhikrMatinCountsForToday, incrementDhikrMatin } from "@/lib/dhikrMatinCounts";

export default function DhikrMatinPage() {
  return (
    <DhikrSteps
      title="Invocations du matin"
      verse="« N'est-ce pas par l'évocation d'Allah que s'apaisent les cœurs ? » Sourate Ar-Ra'd, v.28"
      items={dhikrMatin}
      doneKey="dhikr_matin_done"
      targets={DHIKR_MATIN_TARGETS}
      readCounts={getDhikrMatinCountsForToday}
      increment={incrementDhikrMatin}
    />
  );
}
