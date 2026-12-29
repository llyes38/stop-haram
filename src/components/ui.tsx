"use client";

import { useEffect, useId, useRef } from "react";
import Icon from "@/components/Icon";

/** Petits éléments communs à tous les écrans : mêmes cartes, mêmes onglets, mêmes fenêtres. */
export const CARD = "rounded-3xl bg-card";
export const BTN = "w-full min-h-[52px] rounded-2xl bg-moon px-4 text-ink font-semibold active:scale-[0.98] transition disabled:bg-raised disabled:text-white/45";
export const BTN_SOFT = "w-full min-h-12 rounded-2xl bg-raised px-4 text-white/90 text-sm font-medium active:brightness-125 transition disabled:opacity-50";
export const FIELD = "w-full min-h-[54px] rounded-2xl bg-card px-4 text-base text-white placeholder-white/45 ring-1 ring-white/10 focus:outline-none focus:ring-2 focus:ring-moon";

/** Fenêtre qui monte du bas de l'écran. Se ferme avec la croix, en touchant à côté, ou avec le retour du téléphone. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close.current();
    box.current?.focus();
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      before?.focus?.();
    };
  }, []);
  return (
    <div className="sheet-back fixed inset-0 z-50 flex items-end justify-center bg-[#080d18]/75" onClick={onClose}>
      <div
        ref={box}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        onClick={(e) => e.stopPropagation()}
        className="sheet flex max-h-[88dvh] w-full max-w-[420px] flex-col rounded-t-[28px] bg-card text-white outline-none"
      >
        <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-white/25" aria-hidden />
        <div className="flex shrink-0 items-center justify-between gap-3 px-5 pb-2 pt-2">
          <h2 id={id} className="text-lg font-bold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Fermer" className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-white/70 active:bg-white/10">
            <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" viewBox="0 0 24 24" aria-hidden><path d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 pb-7">{children}</div>
      </div>
    </div>
  );
}

/** Onglets en haut d'un écran. */
export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: readonly (readonly [T, string])[] }) {
  return (
    <div role="tablist" className="flex rounded-full bg-black/25 p-1">
      {items.map(([id, label]) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={value === id}
          onClick={() => onChange(id)}
          className={`min-h-10 min-w-0 flex-1 rounded-full px-1 text-sm font-medium transition ${value === id ? "bg-raised text-white" : "text-white/65"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

/** Bloc qui s'ouvre quand on le touche. */
export function Fold({ title, icon, note, open, children }: { title: string; icon?: React.ReactNode; note?: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details className={`fold ${CARD}`} open={open}>
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-2.5">
        {icon && <span className="flex w-7 shrink-0 justify-center text-xl text-moon" aria-hidden>{typeof icon === "string" ? <Icon e={icon} /> : icon}</span>}
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold text-white">{title}</span>
          {note && <span className="block text-xs text-white/60">{note}</span>}
        </span>
        <svg className="fold-arrow h-5 w-5 shrink-0 text-white/40 transition-transform" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden><path d="M6 9l6 6 6-6" /></svg>
      </summary>
      <div className="px-4 pb-4">{children}</div>
    </details>
  );
}

/** Chiffre avec son nom. */
export function Stat({ value, label, tone = "text-white" }: { value: React.ReactNode; label: string; tone?: string }) {
  return (
    <div className="rounded-2xl bg-card px-2 py-3 text-center">
      <p className={`flex h-7 items-center justify-center text-xl font-semibold tabular-nums ${tone}`}>{value}</p>
      <p className="mt-0.5 text-xs leading-tight text-white/65">{label}</p>
    </div>
  );
}

export const Chevron = () => (
  <svg className="h-5 w-5 shrink-0 text-white/35" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden><path d="M9 5l7 7-7 7" /></svg>
);
