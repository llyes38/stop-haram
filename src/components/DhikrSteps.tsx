"use client";

import { useEffect, useRef, useState } from "react";
import BackButton from "@/components/BackButton";
import { BTN, BTN_SOFT, CARD } from "@/components/ui";
import { useNav } from "@/lib/nav";
import type { DhikrItem } from "@/lib/dhikr";
import { copyToClipboard } from "@/lib/share";
import { todayKey } from "@/lib/date";
import { addInvocations } from "@/lib/progressStats";

const KEYS = ["subhanallah", "alhamdulillah", "allahu_akbar"] as const;
type Key = (typeof KEYS)[number];
type Counts = Record<Key, number>;
const LABELS: Record<Key, string> = { subhanallah: "SubhanAllah", alhamdulillah: "Alhamdulillah", allahu_akbar: "Allahu Akbar" };

type Props = {
  title: string;
  verse: string;
  items: DhikrItem[];
  doneKey: string;
  targets: Counts;
  readCounts: () => Counts;
  increment: (key: Key) => Counts;
};

/** Invocations une par une : le compteur 33/33/34 d'abord, puis une invocation par écran. */
export default function DhikrSteps({ title, verse, items, doneKey, targets, readCounts, increment }: Props) {
  const nav = useNav();
  const [step, setStep] = useState(0);
  const [counts, setCounts] = useState<Counts | null>(null);
  const [copied, setCopied] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const total = items.length + 1;
  const item = step > 0 ? items[step - 1] : null;
  const last = step === total - 1;

  useEffect(() => setCounts(readCounts()), [readCounts]);

  const go = (n: number) => {
    setStep(n);
    setCopied(false);
    top.current?.scrollIntoView();
    window.scrollTo(0, 0);
  };

  const finish = () => {
    if (window.localStorage.getItem(doneKey) !== todayKey()) addInvocations(1);
    window.localStorage.setItem(doneKey, todayKey());
    nav.back("/home");
  };

  return (
    <div ref={top} className="flex w-full flex-col px-4 pt-3 text-white">
      <header className="flex items-center gap-3">
        <BackButton />
        <h1 className="min-w-0 flex-1 text-lg font-bold leading-tight">{title}</h1>
        <span className="text-sm tabular-nums text-white/70">{step + 1}/{total}</span>
      </header>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden>
        <div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${((step + 1) / total) * 100}%` }} />
      </div>

      <div className="flex-1 pb-24 pt-4">
        {!item ? (
          <>
            <p className="mb-3 text-center text-sm text-white/75">Touche pour compter</p>
            <div className="space-y-2">
              {counts && KEYS.map((key) => {
                const full = counts[key] >= targets[key];
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={full}
                    onClick={() => {
                      navigator.vibrate?.(50);
                      setCounts(increment(key));
                    }}
                    className={`relative flex min-h-[76px] w-full items-center justify-between overflow-hidden rounded-2xl border px-5 active:scale-[0.98] transition ${full ? "border-emerald-400/50 text-emerald-100" : "border-white/15 bg-white/[0.06]"}`}
                  >
                    <span className="absolute inset-y-0 left-0 bg-emerald-500/30 transition-all" style={{ width: `${(counts[key] / targets[key]) * 100}%` }} aria-hidden />
                    <span className="relative text-lg font-bold">{LABELS[key]}</span>
                    <span className="relative text-2xl font-bold tabular-nums">{full ? "✓ " : ""}{counts[key]}<span className="text-base font-normal text-white/55">/{targets[key]}</span></span>
                  </button>
                );
              })}
            </div>
            <p className="mt-5 text-center text-sm leading-relaxed text-emerald-200/90">{verse}</p>
            <button type="button" onClick={finish} className="mt-3 min-h-11 w-full text-sm font-medium text-white/70 underline">Je les ai déjà faites</button>
          </>
        ) : (
          <article className={`${CARD} p-4`}>
            <div className="mb-3 flex items-start justify-between gap-3">
              <h2 className="font-bold text-emerald-200">{item.title}</h2>
              {item.repeat != null && <span className="shrink-0 rounded-full bg-emerald-400 px-3 py-0.5 text-sm font-bold text-emerald-950">×{item.repeat}</span>}
            </div>
            {item.arabic && <p className="mb-3 text-xl leading-loose" dir="rtl" lang="ar">{item.arabic}</p>}
            {item.phonetic && <p className="mb-3 text-sm italic text-white/70">{item.phonetic}</p>}
            <p className="text-sm leading-relaxed text-white/90">{item.french}</p>
            {item.merit && <p className="mt-3 border-l-2 border-emerald-400/50 pl-3 text-sm text-emerald-200/90">{item.merit}</p>}
            {item.audioUrl && <audio controls preload="metadata" className="mt-3 h-10 w-full" src={item.audioUrl} />}
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="text-xs text-white/55">{item.reference}</p>
              <button
                type="button"
                onClick={async () => setCopied(await copyToClipboard(item.arabic ? `${item.arabic}\n\n${item.french}` : item.french))}
                className="min-h-10 shrink-0 px-2 text-xs font-semibold text-white/75"
              >
                {copied ? "Copié ✓" : "Copier"}
              </button>
            </div>
          </article>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-16 z-20 mx-auto flex max-w-[420px] gap-2 bg-gradient-to-t from-[#0b2118] from-75% to-transparent px-4 pb-3 pt-6">
        {step > 0 && <button type="button" onClick={() => go(step - 1)} className={`${BTN_SOFT} !w-auto !min-h-12 px-5`}>Précédent</button>}
        <button type="button" onClick={() => (last ? finish() : go(step + 1))} className={BTN}>{last ? "J'ai terminé ✓" : "Suivant"}</button>
      </div>
    </div>
  );
}
