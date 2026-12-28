"use client";

import DefiBar from "@/components/DefiBar";
import { BTN, BTN_SOFT, CARD, Fold, Stat, Tabs } from "@/components/ui";
import { useState, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useStreakDays } from "@/lib/counters";
import { getUser, saveUser, getDayNumber, getSinLabel, hasDefiStarted, getDailyActionsWithSins } from "@/lib/storage";
import { generatePlan, ACTION_1 } from "@/lib/programEngine";
import { getLevelFromDay, LEVEL_NAMES, LEVEL_EMOJIS } from "@/lib/defiLevels";
import { clearDefiDaysStatus, getDefiDaysStatus } from "@/lib/defiDaysStatus";
import { getTemptationStats } from "@/lib/temptationStats";
import { getCurrentStatut } from "@/lib/statuts";
import { getProgressStats, getInvocationsBreakdownToday, type ProgressStats } from "@/lib/progressStats";
import {
  getTotalPoints,
  canOfferFreeMonth,
  createFreeMonthLink,
  POINTS_FOR_FREE_MONTH,
} from "@/lib/pointsGratitude";
import { copyToClipboard } from "@/lib/share";
import { getDons } from "@/lib/sadaqaStorage";
import { getCompletedActionTitlesForToday, getActionHistoryLastDays } from "@/lib/dailyActions";
import { getFoisTarget, getDhikrFoisCount } from "@/lib/dhikrFoisCount";
import { dayKey, todayKey } from "@/lib/date";
import { restartStreak } from "@/lib/rechuteCheck";
import { getRadarScores, getRadarOverallPercent, RADAR_ORDER, RADAR_LABELS } from "@/lib/radarScores";
import type { SelectedSin } from "@/lib/storage";

function formatDateIso(iso: string): string {
  const d = new Date(iso + "T12:00:00");
  const today = todayKey();
  if (iso === today) return "Aujourd'hui";
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (iso === dayKey(yesterday)) return "Hier";
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}

const DEFI_JOURS = 30;
type Tab = "parcours" | "progres";

export default function ParcoursPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [days, setDays] = useState<Array<{
    day: number;
    intentionTitle: string;
    focusTitle: string;
    baseTitle: string;
    additionalItems?: Array<{ title: string; sin?: SelectedSin }>;
  }>>([]);
  const [currentDay, setCurrentDay] = useState<number>(1);
  const [selectedSins, setSelectedSins] = useState<SelectedSin[]>([]);
  const [focusSin, setFocusSin] = useState<SelectedSin | null>(null);
  const [baseSin, setBaseSin] = useState<SelectedSin | null>(null);
  const [user, setUser] = useState<ReturnType<typeof getUser>>(null);
  const [tab, setTab] = useState<Tab>("parcours");
  const [stats, setStats] = useState<{ tempted: number; resisted: number }>({ tempted: 0, resisted: 0 });
  const [progressStats, setProgressStats] = useState<ProgressStats | null>(null);
  const [invocationsBreakdown, setInvocationsBreakdown] = useState<{ total: number; items: Array<{ label: string; count: number }> }>({ total: 0, items: [] });
  const [view, setView] = useState<"bilan" | "courbe" | "partage">("bilan");
  const [picked, setPicked] = useState<number | null>(null);
  const [points, setPoints] = useState(0);
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [offerUrl, setOfferUrl] = useState<string | null>(null);
  const [offerError, setOfferError] = useState<string | null>(null);
  const [toast, setToast] = useState(false);

  useEffect(() => {
    const t = searchParams.get("tab");
    if (t === "progres") setTab("progres");
  }, [searchParams]);

  useEffect(() => {
    setStats(getTemptationStats());
    setProgressStats(getProgressStats());
    setPoints(getTotalPoints());
    if (tab === "progres") {
      const u = getUser();
      const actionItems = getDailyActionsWithSins(u ?? null);
      const completedTitles = getCompletedActionTitlesForToday();
      const dhikrMatinDone =
        typeof window !== "undefined" && window.localStorage.getItem("dhikr_matin_done") === todayKey();
      const dhikrSoirDone =
        typeof window !== "undefined" && window.localStorage.getItem("dhikr_soir_done") === todayKey();
      setInvocationsBreakdown(
        getInvocationsBreakdownToday({
          dhikrMatinDone,
          dhikrSoirDone,
          actionItems,
          completedTitles,
          getFoisTarget,
          getDhikrFoisCount,
        })
      );
    }
  }, [tab]);

  const handleOfferFreeMonth = async () => {
    setOfferError(null);
    try {
      setOfferUrl(await createFreeMonthLink());
      setShowOfferModal(true);
      setPoints(getTotalPoints());
    } catch (e) {
      setOfferError(e instanceof Error ? e.message : "Erreur. Réessaie.");
    }
  };

  const handleCopyOfferLink = async () => {
    if (offerUrl && (await copyToClipboard(offerUrl))) {
      setToast(true);
      setTimeout(() => setToast(false), 2000);
    }
  };

  const closeOfferModal = () => {
    setShowOfferModal(false);
    setOfferUrl(null);
    setPoints(getTotalPoints());
  };

  const streakDays = useStreakDays();

  const chartDataProgres = useMemo(() => {
    const raw = getActionHistoryLastDays(14);
    let sum = 0;
    return raw.map((d) => {
      sum += d.count;
      return { ...d, cumulative: sum };
    });
  }, []);
  const focusSinLabel = user?.plan?.focusSin ? getSinLabel(user.plan.focusSin, user) : null;
  const challengeDay = user?.startDateISO
    ? Math.min(Math.max(getDayNumber(user.startDateISO), 1), DEFI_JOURS)
    : 0;
  const currentStatut = getCurrentStatut(streakDays);
  const ratio = stats.tempted > 0 ? Math.round((100 * stats.resisted) / stats.tempted) : null;

  useEffect(() => {
    let u = getUser();
    if (u?.plan && u?.selectedSins?.length) {
      u = { ...u, plan: generatePlan(u) };
      saveUser(u);
    }
    setUser(u);
    if (!u?.plan?.days?.length) {
      setDays([]);
      setCurrentDay(1);
      setSelectedSins(u?.selectedSins ?? []);
      setFocusSin(u?.plan?.focusSin ?? null);
      setBaseSin(u?.plan?.baseSin ?? null);
      return;
    }
    setSelectedSins(u.selectedSins ?? []);
    if (!hasDefiStarted(u)) {
      setFocusSin(u.plan.focusSin ?? null);
      setBaseSin(u.plan.baseSin ?? null);
      setDays(u.plan.days.slice(0, 7).map((d) => {
        const action1List = ACTION_1[u.plan.focusSin ?? "autre"] ?? ACTION_1.autre;
        const actionsPerDay = u.profileInfo?.actionsPerDay ?? 3;
        let intentionTitle = d.intention?.title;
        if (!intentionTitle || intentionTitle === "Faire mon intention du jour" || intentionTitle?.startsWith("Intention :")) {
          const actionIdx = (d.day - 1) % action1List.length;
          intentionTitle = action1List[actionIdx]?.title ?? "Faire mon intention du jour";
        }
        const additionalItems = d.additionalActions?.map(a => ({ title: a.title, sin: a.sin })) ?? [];
        return {
          day: d.day,
          intentionTitle,
          focusTitle: d.focus.title,
          baseTitle: d.base.title,
          additionalItems: additionalItems.length > 0 ? additionalItems : undefined,
        };
      }));
      setCurrentDay(1);
      return;
    }
    setFocusSin(u.plan.focusSin ?? null);
    setBaseSin(u.plan.baseSin ?? null);
    const dayNum = getDayNumber(u.startDateISO);
    const start = Math.min(Math.max(dayNum - 1, 0), u.plan.days.length - 1);
    const focusSin: SelectedSin = u.plan.focusSin ?? "autre";
    const action1List = ACTION_1[focusSin] ?? ACTION_1.autre;
    const actionsPerDay = u.profileInfo?.actionsPerDay ?? 3;
    const next7 = u.plan.days.slice(start, start + 7).map((d) => {
      // Si pas d'intention ou ancienne intention fixe, utiliser ACTION_1 basé sur le numéro du jour
      let intentionTitle = d.intention?.title;
      if (!intentionTitle || intentionTitle === "Faire mon intention du jour" || intentionTitle.startsWith("Intention :")) {
        const actionIdx = (d.day - 1) % action1List.length;
        intentionTitle = action1List[actionIdx]?.title ?? "Faire mon intention du jour";
      }
      const additionalItems = d.additionalActions?.map(a => ({ title: a.title, sin: a.sin })) ?? [];
      return {
        day: d.day,
        intentionTitle,
        focusTitle: d.focus.title,
        baseTitle: d.base.title,
        additionalItems: additionalItems.length > 0 ? additionalItems : undefined,
      };
    });
    setDays(next7);
    setCurrentDay(Math.min(dayNum, 30));
  }, []);

  const started = hasDefiStarted(user) && currentDay >= 1;
  const level = getLevelFromDay(currentDay);
  const actionsPerDay = user?.profileInfo?.actionsPerDay ?? 3;
  const shownDay = days.find((d) => d.day === (picked ?? currentDay)) ?? days[0];

  return (
    <div className="flex w-full flex-col gap-3 px-4 pb-4 text-white">
      <Tabs value={tab} onChange={setTab} items={[["parcours", "Parcours"], ["progres", "Progrès"]] as const} />

      {tab === "progres" ? (
        /* === CONTENU PROGRÈS === */
        <section className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <Stat value={`${streakDays} jour${streakDays !== 1 ? "s" : ""}`} label="Série sans rechute" tone="text-emerald-200" />
            <Stat value={`${challengeDay}/${DEFI_JOURS}`} label="Défi 30 jours" />
            <Stat value={currentStatut.emoji} label={currentStatut.label} />
          </div>
          <Tabs value={view} onChange={setView} items={[["bilan", "Bilan"], ["courbe", "Courbe"], ["partage", "Dons et points"]] as const} />
          {view === "bilan" && (
            <>
          {/* Radar StopHaram — 6 dimensions */}
          {(() => {
            const scores = getRadarScores();
            const overall = getRadarOverallPercent(scores);
            const cx = 100;
            const cy = 100;
            const R = 78;
            const angles = RADAR_ORDER.map((_, i) => (-90 + i * 60) * (Math.PI / 180));
            const axisPoints = angles.map((a) => ({
              x: cx + R * Math.cos(a),
              y: cy + R * Math.sin(a),
            }));
            const polygonPoints = RADAR_ORDER.map((dim, i) => {
              const r = (scores[dim] / 100) * R;
              const a = angles[i];
              return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
            });
            const polygonPath = polygonPoints.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ") + " Z";
            const labelOffset = R + 16;
            return (
              <div className="rounded-2xl bg-white/5 border border-white/10 px-4 py-4">
                <p className="text-white font-semibold text-base mb-3 text-center">Ton profil StopHaram</p>
                <div className="relative w-full flex justify-center" style={{ height: 220 }}>
                  <svg viewBox="-30 0 260 200" className="h-52 w-full mx-auto" aria-hidden>
                    <defs>
                      <linearGradient id="radar-fill-stop" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="rgb(52, 211, 153)" stopOpacity="0.5" />
                        <stop offset="100%" stopColor="rgb(34, 197, 94)" stopOpacity="0.25" />
                      </linearGradient>
                    </defs>
                    {[1, 2, 3, 4, 5].map((level) => (
                      <circle
                        key={level}
                        cx={cx}
                        cy={cy}
                        r={(level / 5) * R}
                        fill="none"
                        stroke="rgba(255,255,255,0.08)"
                        strokeWidth="0.5"
                      />
                    ))}
                    {angles.map((a, i) => (
                      <line
                        key={i}
                        x1={cx}
                        y1={cy}
                        x2={axisPoints[i].x}
                        y2={axisPoints[i].y}
                        stroke="rgba(255,255,255,0.12)"
                        strokeWidth="0.8"
                      />
                    ))}
                    <path d={polygonPath} fill="url(#radar-fill-stop)" stroke="rgb(52, 211, 153)" strokeWidth="1.5" strokeLinejoin="round" />
                    {RADAR_ORDER.map((dim, i) => {
                      const a = angles[i];
                      const lx = cx + labelOffset * Math.cos(a);
                      const ly = cy + labelOffset * Math.sin(a);
                      return (
                        <text
                          key={dim}
                          x={lx}
                          y={ly}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fill="rgba(255,255,255,0.85)"
                          style={{ fontSize: 10, fontWeight: 500 }}
                        >
                          {RADAR_LABELS[dim]}
                        </text>
                      );
                    })}
                    <text
                      x={cx}
                      y={cy}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill="white"
                      style={{ fontSize: 20, fontWeight: 700 }}
                    >
                      {overall}%
                    </text>
                  </svg>
                </div>
                <p className="text-white/50 text-xs text-center mt-1">Moyenne des 6 dimensions</p>
              </div>
            );
          })()}
              <div className="grid grid-cols-4 gap-2">
                <Stat value={stats.tempted} label="fois tenté" tone="text-amber-200" />
                <Stat value={stats.resisted} label="fois résisté" tone="text-emerald-200" />
                <Stat value={progressStats?.versetsToday ?? 0} label="versets" />
                <Stat value={invocationsBreakdown.total} label="invocations" />
              </div>
              {stats.tempted > 0 && ratio != null && (
                <p className="text-center text-sm text-white/75">Tu tiens bon dans <strong className="text-emerald-300">{ratio}%</strong> des cas face à la tentation.</p>
              )}
            </>
          )}
          {view === "courbe" && (
            <>
          {/* Progression globale — graphique type QUITTTR */}
          <div className="rounded-2xl bg-white/5 border border-white/10 px-5 py-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <p className="text-white font-semibold text-base">Progression globale</p>
              {chartDataProgres.length > 0 && chartDataProgres[0].dateKey && (
                <span className="text-white/50 text-xs">
                  Depuis le {formatDateIso(chartDataProgres[0].dateKey)}
                </span>
              )}
            </div>
            <div className="relative w-full" style={{ height: 160 }}>
              <svg
                viewBox="0 0 280 120"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full"
                aria-hidden
              >
                <defs>
                  <linearGradient id="parcours-progres-area-fill" x1="0" y1="1" x2="0" y2="0">
                    <stop offset="0%" stopColor="rgb(52, 211, 153)" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="rgb(52, 211, 153)" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                {chartDataProgres.length >= 2 && (() => {
                  const w = 280;
                  const h = 120;
                  const maxVal = Math.max(1, ...chartDataProgres.map((d) => d.cumulative));
                  const pts = chartDataProgres.map((d, i) => {
                    const x = (i / Math.max(1, chartDataProgres.length - 1)) * w;
                    const y = h - (d.cumulative / maxVal) * (h - 12);
                    return { x, y };
                  });
                  const areaPath = `M ${pts[0].x} ${h} L ${pts.map((p) => `${p.x} ${p.y}`).join(" L ")} L ${pts[pts.length - 1].x} ${h} Z`;
                  const linePath = `M ${pts.map((p) => `${p.x} ${p.y}`).join(" L ")}`;
                  return (
                    <>
                      <path d={areaPath} fill="url(#parcours-progres-area-fill)" />
                      <path d={linePath} fill="none" stroke="rgb(52, 211, 153)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                    </>
                  );
                })()}
              </svg>
            </div>
            {chartDataProgres.length > 0 && (
              <p className="text-white/50 text-xs mt-1 text-right">
                {chartDataProgres[chartDataProgres.length - 1].cumulative} action{chartDataProgres[chartDataProgres.length - 1].cumulative > 1 ? "s" : ""} réalisée{chartDataProgres[chartDataProgres.length - 1].cumulative > 1 ? "s" : ""} sur 14 jours
              </p>
            )}
          </div>
              {focusSinLabel && (
                <p className={`${CARD} px-4 py-3 text-sm text-white/70`}>Focus actuel : <strong className="text-white">{focusSinLabel}</strong></p>
              )}
            {invocationsBreakdown.items.length > 0 && (
              <div className="rounded-xl bg-white/5 border border-white/10 px-4 py-3">
                <p className="text-emerald-200/90 text-xs font-medium mb-2">Détail (33, 34, 100…)</p>
                <ul className="space-y-1.5 max-h-32 overflow-y-auto">
                  {invocationsBreakdown.items.map((item, i) => (
                    <li key={i} className="flex justify-between items-center gap-2 text-xs">
                      <span className="text-white/80 truncate">{item.label}</span>
                      <span className="text-emerald-200 font-semibold tabular-nums shrink-0">{item.count}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            </>
          )}
          {view === "partage" && (
            <>
          <div className="rounded-2xl bg-amber-500/15 border border-amber-400/30 px-5 py-4">
            <p className="text-amber-200 font-semibold text-sm mb-1">Points de gratitude</p>
            <p className="text-white/80 text-sm mb-3">
              Quiz + défis validés. À partir de {POINTS_FOR_FREE_MONTH} pts : offrir 1 mois gratuit.
            </p>
            <div className="flex items-center justify-between gap-4">
              <span className="text-2xl font-bold text-amber-200 tabular-nums">{points} pts</span>
              {canOfferFreeMonth() ? (
                <button type="button" onClick={handleOfferFreeMonth} className="rounded-xl bg-amber-500/40 border border-amber-400/60 py-2.5 px-4 text-amber-100 font-semibold text-sm hover:bg-amber-500/50 transition-colors">
                  Offrir 1 mois gratuit
                </button>
              ) : (
                <p className="text-amber-200/70 text-xs">Encore {POINTS_FOR_FREE_MONTH - points} pts</p>
              )}
            </div>
            {offerError && <p role="alert" className="mt-2 text-amber-200 text-xs">{offerError}</p>}
          </div>
          {/* Dons enregistrés */}
          {(() => {
            const dons = getDons().slice().reverse();
            const today = todayKey();
            const donsToday = dons.filter((d) => d.dateIso === today).length;
            return (
              <div className="rounded-2xl bg-amber-500/10 border border-amber-400/25 px-5 py-4">
                <p className="text-amber-200 font-semibold text-sm mb-1">Dons enregistrés</p>
                <p className="text-white/60 text-xs mb-3">
                  {dons.length > 0
                    ? donsToday > 0
                      ? `${donsToday} don${donsToday > 1 ? "s" : ""} aujourd'hui · ${dons.length} au total`
                      : `${dons.length} don${dons.length > 1 ? "s" : ""} enregistré${dons.length > 1 ? "s" : ""}`
                    : "Tes dons apparaîtront ici quand tu en enregistreras un."}
                </p>
                {dons.length > 0 && (
                  <ul className="space-y-2 border-t border-amber-400/20 pt-3 max-h-48 overflow-y-auto">
                    {dons.slice(0, 8).map((d, i) => (
                      <li key={i} className="flex justify-between items-start gap-2 text-sm">
                        <div className="min-w-0 flex-1">
                          <span className="text-white/90 block truncate">{d.causeLabel}</span>
                          <span className="text-white/50 text-xs">{formatDateIso(d.dateIso)}</span>
                        </div>
                        <span className="text-amber-200 font-semibold shrink-0">{d.amountEur} €</span>
                      </li>
                    ))}
                  </ul>
                )}
                <button
                  type="button"
                  onClick={() => router.push("/sadaqa")}
                  className="mt-3 w-full rounded-xl bg-amber-500/20 border border-amber-400/30 py-2.5 text-amber-200 text-sm font-medium hover:bg-amber-500/25 transition-colors"
                >
                  Faire un don
                </button>
              </div>
            );
          })()}
          <div className="rounded-2xl bg-violet-500/10 border border-violet-400/25 px-5 py-5">
            <p className="text-violet-200/95 text-sm font-medium text-center mb-1">Au fil de ta progression</p>
            <p className="text-white/90 text-sm text-center mb-3">Offre StopHaram à un proche — augmente ton bien et celui des autres.</p>
            <button type="button" onClick={() => router.push("/checkout?mode=offrir")} className="w-full rounded-xl bg-violet-500/30 border border-violet-400/50 py-3.5 text-violet-200 font-semibold text-sm hover:bg-violet-500/40 transition-colors">
              Offrir à un proche
            </button>
            <a href="/recuperer-lien-cadeau" className="block mt-1 py-2 text-center text-violet-300/80 text-xs hover:text-violet-200 underline">
              Tu viens de payer ? Récupère le lien à partager
            </a>
          </div>
            </>
          )}
        </section>
      ) : (
        /* === CONTENU PARCOURS === */
        <>
      <section className="rounded-3xl border border-emerald-400/30 bg-gradient-to-br from-emerald-500/25 to-emerald-500/5 p-4">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-lg font-bold">Défi 30 jours</h1>
          {started && (
            <span className="rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-100">
              {LEVEL_EMOJIS[level]} Niveau {level} · {LEVEL_NAMES[level]}
            </span>
          )}
        </div>
        {started ? (
          <div className="mt-3"><DefiBar big day={currentDay} status={getDefiDaysStatus()} /></div>
        ) : (
          <>
            <p className="mb-4 mt-1 text-sm text-white/85">Ton plan est prêt. Le jour 1 sera compté à partir d&apos;aujourd&apos;hui.</p>
            <button
              type="button"
              onClick={() => {
                if (!user) return;
                const today = todayKey();
                const updated = {
                  ...user,
                  startDateISO: today,
                  lastCheckinISO: today,
                };
                saveUser(updated);
                setUser(updated);
                restartStreak();
                clearDefiDaysStatus();
                const dayNum = getDayNumber(today);
                const start = Math.min(Math.max(dayNum - 1, 0), user.plan.days.length - 1);
                const focusSinVal: SelectedSin = user.plan.focusSin ?? "autre";
                const action1List = ACTION_1[focusSinVal] ?? ACTION_1.autre;
                const actionsPerDay = user.profileInfo?.actionsPerDay ?? 3;
                const next7 = user.plan.days.slice(start, start + 7).map((d) => {
                  let intentionTitle = d.intention?.title;
                  if (!intentionTitle || intentionTitle === "Faire mon intention du jour" || intentionTitle.startsWith("Intention :")) {
                    const actionIdx = (d.day - 1) % action1List.length;
                    intentionTitle = action1List[actionIdx]?.title ?? "Faire mon intention du jour";
                  }
                  const additionalItems = d.additionalActions?.map(a => ({ title: a.title, sin: a.sin })) ?? [];
                  return {
                    day: d.day,
                    intentionTitle,
                    focusTitle: d.focus.title,
                    baseTitle: d.base.title,
                    additionalItems: additionalItems.length > 0 ? additionalItems : undefined,
                  };
                });
                setDays(next7);
                setCurrentDay(Math.min(dayNum, 30));
              }}
              className={BTN}
            >
              Commencer mon défi
            </button>
          </>
        )}
      </section>

      {days.length === 0 ? (
        <p className="text-sm text-white/70">Ton parcours du jour sera ici. Complète le questionnaire pour générer ton plan.</p>
      ) : (
        <section className={`${CARD} p-3`}>
          <div className="mb-3 grid grid-cols-7 gap-1" role="tablist" aria-label="Choisir un jour">
            {days.map((d) => {
              const locked = getLevelFromDay(d.day) > level;
              const on = d.day === shownDay.day;
              return (
                <button key={d.day} type="button" role="tab" aria-selected={on} onClick={() => setPicked(d.day)} className={`flex min-h-12 flex-col items-center justify-center rounded-xl transition ${on ? "bg-emerald-400 text-emerald-950" : "bg-white/[0.06] text-white/75"}`}>
                  <span className="text-[11px] leading-none">{started && d.day === currentDay ? "Auj." : "Jour"}</span>
                  <span className="mt-1 text-sm font-bold leading-none">{locked ? "🔒" : d.day}</span>
                </button>
              );
            })}
          </div>
          <div className="mb-1 flex items-center justify-between px-1">
            <h2 className="text-[15px] font-bold">{started && shownDay.day === currentDay ? "Aujourd'hui" : `Jour ${shownDay.day}/30`}</h2>
            <button type="button" onClick={() => router.push("/account?tab=plan")} className="min-h-10 text-xs font-semibold text-emerald-200">{actionsPerDay} actions par jour · Modifier</button>
          </div>
          {getLevelFromDay(shownDay.day) > level ? (
            <p className="rounded-2xl bg-amber-500/15 px-4 py-5 text-center text-sm text-amber-100">🔒 Surprise ! Ces actions se débloquent au niveau {getLevelFromDay(shownDay.day)}.</p>
          ) : (
            <ol className="space-y-1.5">
              {[
                { title: shownDay.intentionTitle, sin: focusSin },
                { title: shownDay.focusTitle, sin: focusSin },
                { title: shownDay.baseTitle, sin: baseSin },
                ...(shownDay.additionalItems ?? []),
              ].slice(0, actionsPerDay).map((action, i) => (
                <li key={i} className="flex min-h-[52px] items-center gap-3 rounded-2xl bg-white/[0.06] px-3 py-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500/25 text-xs font-bold text-emerald-100" aria-hidden>{i + 1}</span>
                  <span>
                    <span className="block text-sm font-medium leading-snug">{action.title}</span>
                    {action.sin && <span className="block text-xs text-emerald-200/80">{getSinLabel(action.sin, user)}</span>}
                  </span>
                </li>
              ))}
            </ol>
          )}
          {started && shownDay.day === currentDay && (
            <button type="button" onClick={() => router.push("/home")} className={`${BTN_SOFT} mt-2`}>Faire mes actions du jour</button>
          )}
        </section>
      )}

      {selectedSins.length > 0 && (
        <section className={`${CARD} px-4 py-3`}>
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-bold">Je travaille sur</h2>
            <button type="button" onClick={() => router.push("/quiz?from=parcours")} className="min-h-10 px-1 text-xs font-semibold text-emerald-200">Modifier</button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {selectedSins.map((sin) => (
              <span key={sin} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${sin === focusSin ? "bg-amber-500/25 text-amber-100" : "bg-white/10 text-white/85"}`}>
                {getSinLabel(sin, user)}{sin === focusSin && " (priorité)"}
              </span>
            ))}
          </div>
        </section>
      )}

      <Fold title="Les règles du défi" icon="💡">
        <ul className="space-y-2 text-sm text-white/85">
          <li>Chaque jour, tu as {actionsPerDay} actions choisies selon tes péchés. Les faire toutes valide ta journée.</li>
          <li>Tu changes de niveau tous les 5 jours, et les actions deviennent plus exigeantes.</li>
          <li>Si tu rechutes, tu perds la validation du jour, mais le parcours continue.</li>
          <li className="text-emerald-200">Allah regarde l&apos;effort sincère, pas la perfection.</li>
        </ul>
      </Fold>
        </>
      )}

      {/* Modal : lien 1 mois gratuit */}
      {showOfferModal && offerUrl && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 px-4 pb-8">
          <div className="w-full max-w-[420px] rounded-2xl bg-[#0a1f12] border border-amber-400/40 px-5 py-5 shadow-xl">
            <h3 className="text-amber-200 font-semibold text-lg mb-2">Cadeau généré !</h3>
            <p className="text-white/80 text-sm mb-4">Partage ce lien à un proche pour 1 mois gratuit.</p>
            <div className="rounded-xl bg-white/5 border border-white/10 px-4 py-3 mb-4 break-all text-white/90 text-xs">{offerUrl}</div>
            <div className="flex gap-2">
              <button type="button" onClick={handleCopyOfferLink} className="flex-1 rounded-xl bg-amber-500/40 border border-amber-400/60 py-3 text-amber-100 font-semibold text-sm hover:bg-amber-500/50 transition-colors">Copier</button>
              <button type="button" onClick={closeOfferModal} className="rounded-xl bg-white/10 py-3 px-4 text-white/90 text-sm font-medium hover:bg-white/20 transition-colors">Fermer</button>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 rounded-full bg-emerald-500/90 text-white text-sm font-medium px-4 py-2 shadow-lg">Copié ✅</div>
      )}
    </div>
  );
}
