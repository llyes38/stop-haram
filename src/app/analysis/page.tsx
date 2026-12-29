"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useNav } from "@/lib/nav";
import Etape from "@/components/Etape";
import Moon from "@/components/Moon";
import { hasLocalAccess } from "@/lib/access";
import { updateLastRoute } from "@/lib/authState";

export default function AnalysisPage() {
  const router = useRouter();
  const nav = useNav();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (hasLocalAccess()) {
      nav.enter("/home");
      return;
    }
    updateLastRoute("/analysis");
  }, [nav]);

  useEffect(() => {
    const duration = 2500; // 2.5 secondes
    const steps = 100;
    const interval = duration / steps;

    let currentStep = 0;
    let done: ReturnType<typeof setTimeout> | undefined;
    const timer = setInterval(() => {
      currentStep++;
      const newProgress = Math.min(currentStep, 100);
      setProgress(newProgress);

      if (newProgress >= 100) {
        clearInterval(timer);
        // Rediriger vers /analysis/result après un court délai
        done = setTimeout(() => {
          router.replace("/analysis/result");
        }, 300);
      }
    }, interval);

    return () => {
      clearInterval(timer);
      clearTimeout(done);
    };
  }, [router]);

  return (
    <Etape id="analyse" onBack={() => nav.back("/quiz?etape=11")} center>
      <div className="flex flex-col items-center pb-24 text-center">
        <Moon part={progress / 100} className="mb-10 h-52 w-52 drop-shadow-[0_0_44px_rgba(247,232,192,0.28)]" />
        <p className="mb-3 text-4xl font-bold tabular-nums text-moon">{progress}%</p>
        <h1 className="mb-2 text-[26px] font-bold">Calcul en cours</h1>
        <p className="text-white/75">Construction de ton plan personnalisé</p>
      </div>
    </Etape>
  );
}
