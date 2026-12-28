"use client";

import DhikrSteps from "@/components/DhikrSteps";
import { dhikrSoir } from "@/lib/dhikrSoir";
import { DHIKR_SOIR_TARGETS, getDhikrSoirCountsForToday, incrementDhikrSoir } from "@/lib/dhikrSoirCounts";

export default function DhikrSoirPage() {
  return (
    <DhikrSteps
      title="Invocations avant de dormir"
      verse="« Que tu glorifies Allah 33 fois avant de dormir, que tu loues Allah 33 fois, puis que tu proclames Sa grandeur 34 fois. » Rapporté par Alî (ra)"
      items={dhikrSoir}
      doneKey="dhikr_soir_done"
      targets={DHIKR_SOIR_TARGETS}
      readCounts={getDhikrSoirCountsForToday}
      increment={incrementDhikrSoir}
    />
  );
}
