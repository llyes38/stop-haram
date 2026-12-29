"use client";

import { useEffect, useRef } from "react";
import BackButton from "@/components/BackButton";

/**
 * Un écran du parcours d'arrivée : retour et avancée en haut, une seule chose à lire ou à choisir,
 * et le bouton pour continuer toujours en bas, sous le pouce.
 */
export default function Etape({
  id,
  part,
  back,
  onBack,
  onSkip,
  onSwipeNext,
  onSwipeBack,
  footer,
  center,
  children,
}: {
  /** Change à chaque écran : remonte en haut et rejoue l'arrivée. */
  id: string;
  /** Avancée dans tout le parcours, de 0 à 1. */
  part?: number;
  back?: string;
  onBack?: () => void;
  onSkip?: () => void;
  onSwipeNext?: () => void;
  onSwipeBack?: () => void;
  footer?: React.ReactNode;
  center?: boolean;
  children: React.ReactNode;
}) {
  const touch = useRef<{ x: number; y: number } | null>(null);
  const hasBack = !!(back || onBack);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  return (
    <main
      className="sky flex min-h-dvh w-full touch-pan-y flex-col overflow-x-clip text-white"
      onTouchStart={(e) => {
        touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }}
      onTouchEnd={(e) => {
        const from = touch.current;
        touch.current = null;
        if (!from) return;
        const dx = e.changedTouches[0].clientX - from.x;
        const dy = e.changedTouches[0].clientY - from.y;
        if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
        if (dx < 0) onSwipeNext?.();
        else onSwipeBack?.();
      }}
    >
      <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col px-5">
        {(hasBack || part !== undefined || onSkip) && (
          <header className="flex min-h-[68px] items-center gap-4 pt-3">
            {hasBack && <BackButton fallback={back} onClick={onBack} />}
            {part !== undefined ? (
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label="Avancée" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(part * 100)}>
                <div className="h-full rounded-full bg-moon transition-[width] duration-500 ease-out" style={{ width: `${part * 100}%` }} />
              </div>
            ) : (
              <span className="flex-1" />
            )}
            {onSkip ? (
              <button type="button" onClick={onSkip} className="-mr-2 min-h-11 px-2 text-sm font-medium text-white/70 active:text-white">
                Passer
              </button>
            ) : (
              part !== undefined && <span className="w-1 shrink-0" aria-hidden />
            )}
          </header>
        )}
        <div key={id} className={`etape-in flex flex-1 flex-col pb-4 pt-3 ${center ? "justify-center" : ""}`}>
          {children}
        </div>
        {footer && (
          <div className="sticky bottom-0 z-20 -mx-5 bg-gradient-to-t from-night from-75% to-transparent px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-7">
            {footer}
          </div>
        )}
      </div>
    </main>
  );
}

/** Titre d'une question, avec sa consigne. */
export function Question({ title, note }: { title: React.ReactNode; note?: React.ReactNode }) {
  return (
    <div className="mb-4">
      <h1 className="text-balance text-[26px] font-bold leading-[1.2]">{title}</h1>
      {note && <p className="mt-2 text-sm leading-relaxed text-white/70">{note}</p>}
    </div>
  );
}

/** Une réponse à toucher. La case native reste là pour les lecteurs d'écran et le clavier. */
export function Choix({
  checked,
  onChange,
  icon,
  single,
  compact,
  children,
}: {
  checked: boolean;
  onChange: () => void;
  icon?: React.ReactNode;
  single?: boolean;
  compact?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label
      className={`relative flex cursor-pointer items-center gap-3 rounded-2xl px-4 text-[15px] leading-snug transition active:scale-[0.985] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-moon ${
        compact ? "min-h-[46px] py-2" : "min-h-[58px] py-3"
      } ${checked ? "bg-raised font-medium text-white ring-2 ring-moon" : "bg-card text-white/90"}`}
    >
      <input
        type={single ? "radio" : "checkbox"}
        checked={checked}
        onChange={onChange}
        onClick={single && checked ? onChange : undefined}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
      {icon}
      <span className="min-w-0 flex-1">{children}</span>
      <span
        aria-hidden
        className={`flex h-6 w-6 shrink-0 items-center justify-center transition ${single ? "rounded-full" : "rounded-lg"} ${checked ? "bg-moon text-ink" : "border-2 border-white/25"}`}
      >
        {checked && (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
        )}
      </span>
    </label>
  );
}
