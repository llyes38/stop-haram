"use client";

import Etape from "@/components/Etape";
import { BTN } from "@/components/ui";
import Icon from "@/components/Icon";
import { useState, useCallback } from "react";
import { useNav, useUrlStep } from "@/lib/nav";
import { DEFI_DAYS, formatStreak, getDefiDay, getStreakDays, isActionDoneToday } from "@/lib/counters";
import { getProgressStats } from "@/lib/progressStats";
import { STATUTS } from "@/lib/statuts";
import { getDailyActionsWithSins, getSinLabel, getUser } from "@/lib/storage";
import { setDecouverteSeen } from "@/lib/decouverteStorage";


/** Les vraies valeurs du compte, jamais des exemples. */
function readMine() {
  const user = getUser();
  const items = getDailyActionsWithSins(user).filter((a) => !/^Invocations (du matin|avant de dormir)$/.test(a.title));
  const stats = getProgressStats();
  return {
    streakDays: getStreakDays(),
    defiDay: Math.min(getDefiDay(), DEFI_DAYS),
    actions: items.map((a) => ({ title: a.title, done: isActionDoneToday(a.title, a.desc) })),
    sins: (user?.selectedSins ?? []).map((s) => getSinLabel(s, user)),
    versets: stats.versetsTotal,
    invocations: stats.invocationsTotal,
  };
}

const buildSlides = (me: ReturnType<typeof readMine>) => [
  {
    title: "Bienvenue sur StopHaram",
    subtitle: "Tu es sur la bonne voie",
    text: "Chaque jour, tu vois ton avancée et tes actions personnalisées.",
    mockup: (
      <div className="w-full max-w-[280px] mx-auto rounded-xl bg-emerald-500/15 px-4 py-4">
        <p className="text-emerald-200 text-xs font-semibold text-center mb-2">Tu es sur la bonne voie depuis</p>
        <p className="text-2xl font-bold text-white text-center tabular-nums">{formatStreak(me.streakDays)}</p>
        <p className="text-emerald-200/80 text-xs text-center mt-1">sans rechute</p>
        <div className="mt-3 pt-3 border-t border-white/10">
          <p className="text-white/70 text-xs font-medium">Défi 30 jours</p>
          <div className="h-1.5 rounded-full bg-white/10 mt-1 overflow-hidden">
            <div className="h-full bg-emerald-400/80 rounded-full" style={{ width: `${(me.defiDay / DEFI_DAYS) * 100}%` }} />
          </div>
          <p className="text-white/50 text-xs mt-1">{me.defiDay ? `Jour ${me.defiDay}/${DEFI_DAYS}` : "Pas encore commencé"}</p>
        </div>
      </div>
    ),
  },
  {
    title: "Actions du jour",
    subtitle: "Valide ta journée",
    text: "3 à 10 actions personnalisées selon tes péchés. Dhikr, sadaqa, Coran…",
    mockup: (
      <div className="w-full max-w-[280px] mx-auto rounded-xl bg-card px-4 py-4">
        <p className="text-emerald-200/90 text-xs font-semibold mb-3">{me.actions.length} actions par jour</p>
        <div className="space-y-2">
          {me.actions.slice(0, 3).map((a, i) => (
            <div key={i} className="flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/30 text-emerald-200 text-xs font-bold">{a.done ? "✓" : i + 1}</span>
              <span className={`text-white/90 text-xs ${a.done ? "line-through" : ""}`}>{a.title}</span>
            </div>
          ))}
        </div>
        <p className="text-emerald-200/70 text-xs mt-2">+ Faire une sadaqa (don)</p>
      </div>
    ),
  },
  {
    title: "Parcours & Progrès",
    subtitle: "Ton plan 30 jours",
    text: "Parcours détaillé, versets lus, invocations, statuts à débloquer.",
    mockup: (
      <div className="w-full max-w-[280px] mx-auto rounded-xl bg-card px-4 py-4">
        <p className="text-white/80 text-xs font-semibold mb-2">Parcours quotidien</p>
        <div className="flex flex-wrap gap-2 mb-2">
          {me.sins.map((s, i) => (
            <span key={i} className="rounded-full bg-raised px-2 py-0.5 text-amber-200 text-xs">{s}</span>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2 mt-3">
          <div className="rounded-lg bg-emerald-500/15 px-2 py-2 text-center">
            <p className="text-lg font-bold text-emerald-200 tabular-nums">{me.versets}</p>
            <p className="text-emerald-200/80 text-xs">versets lus</p>
          </div>
          <div className="rounded-lg bg-emerald-500/15 px-2 py-2 text-center">
            <p className="text-lg font-bold text-emerald-200 tabular-nums">{me.invocations}</p>
            <p className="text-emerald-200/80 text-xs">invocations</p>
          </div>
        </div>
        <p className="text-white/50 text-xs mt-2">Statuts : {STATUTS.slice(0, 3).map((x) => x.label).join(" → ")} → …</p>
      </div>
    ),
  },
  {
    title: "Allah est avec toi",
    subtitle: "Tu n'es pas seul",
    text: "Bouton « Je vais craquer » + Se confier (IA) dans le menu. Urgence, invocations, conseils.",
    mockup: (
      <div className="w-full max-w-[280px] mx-auto space-y-2">
        <div className="rounded-xl bg-red-500/15 px-4 py-3 flex items-center gap-3">
          <Icon e="🆘" className="h-6 w-6 text-red-300" />
          <div>
            <p className="text-red-200 font-semibold text-sm">Je vais craquer</p>
            <p className="text-red-200/70 text-xs">Ô Allah, aide-moi</p>
          </div>
        </div>
        <div className="rounded-xl bg-raised px-4 py-3 flex items-center gap-3">
          <Icon e="🤲" className="h-6 w-6 text-moon" />
          <div>
            <p className="text-violet-200 font-semibold text-sm">Se confier</p>
            <p className="text-violet-200/70 text-xs">Menu central — IA bienveillante</p>
          </div>
        </div>
      </div>
    ),
  },
];

export default function DecouvertePage() {
  const nav = useNav();
  const [slides] = useState(() => buildSlides(readMine()));
  const { value, open, close } = useUrlStep("page");
  const index = Math.min(slides.length, Math.max(1, Number(value) || 1)) - 1;
  const slide = slides[index];
  const isLast = index === slides.length - 1;

  const handleNext = useCallback(() => {
    if (isLast) {
      setDecouverteSeen();
      nav.enter("/home");
    } else {
      open(String(index + 2));
    }
  }, [isLast, index, nav, open]);

  const handlePrev = useCallback(() => {
    if (index > 0) close(index > 1 ? String(index) : null);
  }, [index, close]);

  const handleSkip = () => {
    setDecouverteSeen();
    nav.enter("/home");
  };

  return (
    <Etape
      id={String(index)}
      part={(index + 1) / slides.length}
      onBack={index > 0 ? handlePrev : undefined}
      onSkip={isLast ? undefined : handleSkip}
      onSwipeNext={handleNext}
      onSwipeBack={handlePrev}
      footer={<button type="button" onClick={handleNext} className={BTN}>{isLast ? "C'est parti" : "Suivant"}</button>}
      center
    >
      <div className="mb-8 flex min-h-[180px] w-full items-center justify-center">{slide.mockup}</div>
      <p className="mb-2 text-center text-sm font-medium text-moon">{slide.subtitle}</p>
      <h1 className="mb-3 text-balance text-center text-[26px] font-bold leading-[1.2]">{slide.title}</h1>
      <p className="mx-auto max-w-[330px] text-balance text-center leading-relaxed text-white/80">{slide.text}</p>
    </Etape>
  );
}
