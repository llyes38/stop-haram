"use client";

import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useUrlStep } from "@/lib/nav";
import { formatStreak, getDefiDay, isActionDoneToday, isDayDone, useStreakMs } from "@/lib/counters";
import { publishProgress } from "@/lib/challengeProgress";
import { getUser, saveUser, getDayNumber, getDailyActionLabels, getDailyActionsWithSins, getSinLabel } from "@/lib/storage";
import { getProfile } from "@/lib/authState";
import { generatePlan } from "@/lib/programEngine";
import type { SelectedSin } from "@/lib/storage";
import { getTemptationStats, incrementTempted } from "@/lib/temptationStats";
import { getCurrentStatut, isStatutUnlocked, STATUTS, type Statut } from "@/lib/statuts";
import {
  getTodayActionsState,
  getCompletedActionTitlesForToday,
  toggleActionByTitle,
  type ActionId,
  type DailyActionsState,
} from "@/lib/dailyActions";
import {
  addVersets,
  isVerseAction,
  versetsFromActionLabel,
} from "@/lib/progressStats";
import PrayerTimesCard from "@/components/PrayerTimesCard";
import QuizLudiqueBlock from "@/components/QuizLudiqueBlock";
import { todayKey } from "@/lib/date";
import { hasDonToday } from "@/lib/sadaqaStorage";
import { getDefiDaysStatus, setDefiDayStatus, unvalidateDefiDay } from "@/lib/defiDaysStatus";
import { addDefiDayPoints, addActionPoint, flyPointToBadge } from "@/lib/pointsGratitude";
import { getLevelFromDay } from "@/lib/defiLevels";
import { ShareNetwork } from "@phosphor-icons/react";
import DefiBar from "@/components/DefiBar";
import Icon from "@/components/Icon";
import Moon from "@/components/Moon";
import { BTN, CARD, Chevron, Sheet, Stat } from "@/components/ui";
import ShareCard from "@/components/ShareCard";
import { APP_URL, shareWithNative, copyToClipboard } from "@/lib/share";
import { useAuthStatus } from "@/components/auth/AuthProvider";
import {
  getDhikrMatinCountsForToday,
  incrementDhikrMatin,
  DHIKR_MATIN_TARGETS,
  resetDhikrMatinCountsForToday,
  type DhikrMatinCounts,
} from "@/lib/dhikrMatinCounts";
import {
  getDhikrSoirCountsForToday,
  resetDhikrSoirCountsForToday,
  type DhikrSoirCounts,
} from "@/lib/dhikrSoirCounts";
import {
  getFoisTarget,
  getDhikrFoisCount,
  incrementDhikrFoisCount,
  resetDhikrFoisCount,
} from "@/lib/dhikrFoisCount";

const DEFI_JOURS = 30;


/** Versets et hadiths en rapport précis avec le thème de l'action. */
type VerseRef = { text: string; ref: string };
const VERSETS_PAR_THEME: Array<{ keywords: RegExp; verses: VerseRef[] }> = [
  {
    keywords: /\b(dhikr|invocation|Subhanallah|Alhamdulillah|Astaghfirullah|La ilaha illa Allah|évocation)\b/i,
    verses: [
      { text: "N'est-ce pas par l'évocation d'Allah que s'apaisent les cœurs ?", ref: "Sourate Ar-Ra'd, v.28" },
      { text: "Le dhikr d'Allah est ce qu'il y a de plus grand.", ref: "Sourate Al-'Ankabût, v.45" },
      { text: "Invoque ton Seigneur en toi-même, en humilité et crainte.", ref: "Sourate Al-A'râf, v.205" },
    ],
  },
  {
    keywords: /\b(ablutions?|wudu|ghusl|propreté)\b/i,
    verses: [
      { text: "La propreté est la moitié de la foi.", ref: "Rapporté par Muslim" },
      { text: "Allah aime ceux qui se repentent et ceux qui se purifient.", ref: "Sourate Al-Baqara, v.222" },
    ],
  },
  {
    keywords: /\b(prière|prier|raka'at|Duha|Witr|Tahajjud|sunan)\b/i,
    verses: [
      { text: "La prière préserve de la turpitude et du blâmable.", ref: "Sourate Al-'Ankabût, v.45" },
      { text: "Celui qui accomplit une prière surérogatoire sincèrement, ses péchés lui seront pardonnés.", ref: "Rapporté par Al-Bukhârî" },
      { text: "Le Prophète (saws) ne délaissait jamais la prière Witr.", ref: "Rapporté par Al-Bukhârî" },
    ],
  },
  {
    keywords: /\b(Coran|sourate|réciter|récite|Ya-Sin|Al-Mulk|Al-Ikhlas|Al-Kahf|verset)\b/i,
    verses: [
      { text: "Récitez le Coran, car il viendra intercéder pour ses lecteurs au Jour de la Résurrection.", ref: "Rapporté par Muslim" },
      { text: "Ce Coran guide vers ce qu'il y a de plus droit.", ref: "Sourate Al-Isra, v.9" },
      { text: "Et récite ce qui t'est révélé du Livre.", ref: "Sourate Al-'Ankabût, v.45" },
    ],
  },
  {
    keywords: /\b(sadaqa|aumône|don)\b/i,
    verses: [
      { text: "L'aumône éteint le péché comme l'eau éteint le feu.", ref: "Rapporté par At-Tirmidhî" },
      { text: "Ce que vous dépensez du bien, c'est pour vous-mêmes.", ref: "Sourate Al-Baqara, v.272" },
    ],
  },
  {
    keywords: /\b(voisin)\b/i,
    verses: [
      { text: "Le meilleur des voisins auprès d'Allah est le meilleur envers son voisin.", ref: "Rapporté par At-Tirmidhî" },
      { text: "Jibril ne cessa de me recommander le voisin.", ref: "Rapporté par Al-Bukhârî" },
    ],
  },
  {
    keywords: /\b(famille|mère|père|parent|proche)\b/i,
    verses: [
      { text: "Et ton Seigneur a décrété de n'adorer que Lui et d'être bienfaisant envers les parents.", ref: "Sourate Al-Isra, v.23" },
      { text: "Maintenir les liens de parenté prolonge la vie et étend la subsistance.", ref: "Rapporté par Al-Bukhârî" },
    ],
  },
  {
    keywords: /\b(colère|colère)\b/i,
    verses: [
      { text: "La colère vient de Shaytan, et Shaytan est créé de feu. Le feu s'éteint avec l'eau.", ref: "Rapporté par Abû Dâwûd" },
      { text: "Le fort n'est pas celui qui terrasse, mais celui qui se maîtrise dans la colère.", ref: "Rapporté par Al-Bukhârî" },
    ],
  },
  {
    keywords: /\b(intention|niyyah)\b/i,
    verses: [
      { text: "Les actes ne valent que par leurs intentions.", ref: "Rapporté par Al-Bukhârî et Muslim" },
      { text: "Allah ne regarde pas vos apparences ni vos biens, mais Il regarde vos cœurs et vos œuvres.", ref: "Rapporté par Muslim" },
    ],
  },
  {
    keywords: /\b(salawat|Prophète|Muhammad)\b/i,
    verses: [
      { text: "Allah et Ses anges prient sur le Prophète. Ô vous qui croyez, priez sur lui.", ref: "Sourate Al-Ahzâb, v.56" },
      { text: "Celui qui envoie une prière sur moi, Allah envoie dix sur lui.", ref: "Rapporté par Muslim" },
    ],
  },
  {
    keywords: /\b(Ayat al-Kursi|Al-Falaq|An-Nas|protection|Shaytan)\b/i,
    verses: [
      { text: "Quiconque récite Ayat al-Kursi le soir, une garde sera établie sur lui jusqu'au matin.", ref: "Rapporté par Al-Bukhârî" },
      { text: "Dis : Je me réfugie auprès du Seigneur de l'aube naissante.", ref: "Sourate Al-Falaq, v.1" },
    ],
  },
  {
    keywords: /\b(istighfar|repentir|Astaghfirullah)\b/i,
    verses: [
      { text: "Quiconque se repent et accomplit de bonnes œuvres, Allah transforme ses mauvaises actions en bonnes.", ref: "Sourate Al-Furqân, v.70" },
      { text: "Par Allah, je demande pardon à Allah et je me repens plus de soixante-dix fois par jour.", ref: "Rapporté par Al-Bukhârî (parole du Prophète)" },
    ],
  },
  {
    keywords: /\b(sourire|sourire|geste amical|amical|bienveillance|douceur)\b/i,
    verses: [
      { text: "La douceur n'orne une chose sans l'embellir.", ref: "Rapporté par Muslim" },
      { text: "Un sourire envers ton frère est une aumône.", ref: "Rapporté par At-Tirmidhî" },
    ],
  },
  {
    keywords: /\b(musique|Coran|écouter|nasheed)\b/i,
    verses: [
      { text: "N'est-ce pas par l'évocation d'Allah que s'apaisent les cœurs ?", ref: "Sourate Ar-Ra'd, v.28" },
      { text: "Le Coran apaise les cœurs et élève l'âme.", ref: "Sourate Ar-Ra'd, v.28" },
    ],
  },
  {
    keywords: /\b(mosquée)\b/i,
    verses: [
      { text: "Chaque pas vers la mosquée efface un péché et élève d'un degré.", ref: "Rapporté par Muslim" },
    ],
  },
  {
    keywords: /\b(marche|marcher|sport)\b/i,
    verses: [
      { text: "Transforme chaque pas en dhikr : « Subhanallah, Alhamdulillah, La ilaha illa Allah, Allahu Akbar ».", ref: "Rapporté par Muslim (dhikr en marchant)" },
    ],
  },
];

const VERSETS_GENERIQUES: VerseRef[] = [
  { text: "Les bonnes actions effacent les mauvaises.", ref: "Sourate Houd, v.114" },
  { text: "Quiconque accomplit une bonne action en aura dix fois autant.", ref: "Sourate Al-An'am, v.160" },
  { text: "Celui qui se rapproche de Moi d'un empan, Je me rapproche de lui d'une coudée.", ref: "Hadith Qudsi" },
];

function getVerseOuHadithPourAction(
  actionTitle: string,
  actionDesc: string | undefined,
  actionIndex: number
): VerseRef {
  const texte = `${actionTitle} ${actionDesc ?? ""}`.toLowerCase();
  for (const { keywords, verses } of VERSETS_PAR_THEME) {
    if (keywords.test(texte)) {
      const idx = actionIndex % verses.length;
      return verses[idx];
    }
  }
  const idx = actionIndex % VERSETS_GENERIQUES.length;
  return VERSETS_GENERIQUES[idx];
}

function formatElapsed(ms: number): { days: number; hours: number; minutes: number; seconds: number } {
  const sec = Math.floor(ms / 1000) % 60;
  const min = Math.floor(ms / 60000) % 60;
  const hours = Math.floor(ms / 3600000) % 24;
  const days = Math.floor(ms / 86400000);
  return { days, hours, minutes: min, seconds: sec };
}

type ActionItem = { title: string; desc?: string; sin?: SelectedSin };

function shownItems(items: ActionItem[], labels: string[]): ActionItem[] {
  return items.length > 0 ? items : labels.map((title) => ({ title }));
}

export default function HomePage() {
  const router = useRouter();
  const { isGuest } = useAuthStatus();
  const pathname = usePathname();
  const [name, setName] = useState("");
  const streakMs = useStreakMs();
  const streakDays = Math.floor(streakMs / 86_400_000);
  const elapsed = formatElapsed(streakMs);
  const [stats, setStats] = useState<{ tempted: number; resisted: number }>({ tempted: 0, resisted: 0 });
  const [whyStop, setWhyStop] = useState("");
  const [whyStopDraft, setWhyStopDraft] = useState<string | null>(null);
  const [allShown, setAllShown] = useState(false);
  const [challengeDay, setChallengeDay] = useState<number>(0);
  const [startDateISO, setStartDateISO] = useState<string | null>(null);
  const { value: modal, open: openModal, close } = useUrlStep("voir");
  const closeModal = () => close();
  const [actionLabels, setActionLabels] = useState<string[]>([
    "Faire mon intention du jour",
    "Lire un rappel ou une invocation",
    "Une action concrète vers mon objectif",
  ]);
  const [actionItems, setActionItems] = useState<Array<{ title: string; desc?: string; sin?: SelectedSin }>>([]);
  const selectedActionIndex = modal?.startsWith("action-") ? Number(modal.slice(7)) : null;
  const [actionsState, setActionsState] = useState<Partial<DailyActionsState>>({});
  const [completedTitles, setCompletedTitles] = useState<string[]>([]);
  const [focusSin, setFocusSin] = useState<SelectedSin | null>(null);
  const [baseSin, setBaseSin] = useState<SelectedSin | null>(null);
  const [dhikrDoneToday, setDhikrDoneToday] = useState(false);
  const [sadaqaDoneToday, setSadaqaDoneToday] = useState(false);
  const [defiStatus, setDefiStatus] = useState<Record<number, "validated" | "failed">>({});
  const [dhikrMatinCounts, setDhikrMatinCounts] = useState<DhikrMatinCounts | null>(null);
  const [dhikrSoirDoneToday, setDhikrSoirDoneToday] = useState(false);
  const [dhikrSoirCounts, setDhikrSoirCounts] = useState<DhikrSoirCounts | null>(null);
  const [dhikrFoisCount, setDhikrFoisCount] = useState<number | null>(null);

  useEffect(() => {
    let u = getUser();
    if (u?.plan && u?.selectedSins?.length) {
      u = { ...u, plan: generatePlan(u) };
      saveUser(u);
    }
    setWhyStop(u?.profileInfo?.whyStop?.trim() || "");
    if (u?.startDateISO) {
      setStartDateISO(u.startDateISO);
      const day = getDayNumber(u.startDateISO);
      setChallengeDay(Math.min(Math.max(1, day), DEFI_JOURS));
    } else {
      setStartDateISO(null);
      setChallengeDay(0);
    }
    const items = getDailyActionsWithSins(u ?? null);
    setActionItems(items);
    setActionLabels(items.map((i) => i.title));
    const actionsCount = items.length;
    setActionsState(getTodayActionsState(actionsCount));
    setCompletedTitles(getCompletedActionTitlesForToday());
    setFocusSin(u?.plan?.focusSin ?? null);
    setBaseSin(u?.plan?.baseSin ?? null);
    if (typeof window !== "undefined") {
      const raw = window.localStorage.getItem("dhikr_matin_done");
      setDhikrDoneToday(raw === todayKey());
      const rawSoir = window.localStorage.getItem("dhikr_soir_done");
      setDhikrSoirDoneToday(rawSoir === todayKey());
    }
    setSadaqaDoneToday(hasDonToday());
    setDefiStatus(getDefiDaysStatus());
    // Re-lit le nom à chaque affichage de la page (ex. retour du profil après modification)
    const legacyName = typeof window === "undefined" ? null : window.localStorage.getItem("user_name");
    setName(u?.name?.trim() || getProfile()?.name?.trim() || legacyName?.trim() || "");
  }, [pathname]);

  useEffect(() => {
    setStats(getTemptationStats());
  }, [pathname]);

  useEffect(() => {
    if (selectedActionIndex == null) {
      setDhikrMatinCounts(null);
      setDhikrSoirCounts(null);
      setDhikrFoisCount(null);
      return;
    }
    const itemsToShow = shownItems(actionItems, actionLabels);
    const item = itemsToShow[selectedActionIndex];
    if (item?.title === "Invocations du matin") {
      setDhikrMatinCounts(getDhikrMatinCountsForToday());
      setDhikrSoirCounts(null);
      setDhikrFoisCount(null);
    } else if (item?.title === "Invocations avant de dormir") {
      setDhikrSoirCounts(getDhikrSoirCountsForToday());
      setDhikrMatinCounts(null);
      setDhikrFoisCount(null);
    } else if (item && getFoisTarget(item.title, item.desc) != null) {
      setDhikrFoisCount(getDhikrFoisCount(item.title));
      setDhikrMatinCounts(null);
      setDhikrSoirCounts(null);
    } else {
      setDhikrMatinCounts(null);
      setDhikrSoirCounts(null);
      setDhikrFoisCount(null);
    }
  }, [selectedActionIndex, actionItems, actionLabels]);

  useEffect(() => {
    // Avant ou après les 30 jours, il n'y a rien à valider.
    const day = getDefiDay();
    if (day < 1 || day > DEFI_JOURS || !isDayDone(actionItems)) return;
    const status = getDefiDaysStatus();
    if (status[day] === "validated") return;
    setDefiDayStatus(day, "validated");
    setDefiStatus({ ...status, [day]: "validated" });
    addDefiDayPoints(day);
    void publishProgress();
  }, [actionItems, completedTitles, dhikrDoneToday, dhikrFoisCount]);

  const currentStatut = getCurrentStatut(streakDays);

  const nextStatut = STATUTS.find((x) => x.minDays > streakDays);
  const toNext = nextStatut ? (streakMs / 86_400_000 - currentStatut.minDays) / (nextStatut.minDays - currentStatut.minDays) : 1;
  const user = getUser();
  const indexed = shownItems(actionItems, actionLabels).map((item, i) => ({ item, i }));
  const isCommon = (title: string) => title === "Invocations du matin" || title === "Invocations avant de dormir";
  const mine = indexed.filter(({ item }) => !isCommon(item.title));
  const common = indexed.filter(({ item }) => isCommon(item.title));
  const dayDone = isDayDone(actionItems);

  const ratio = stats.tempted > 0 ? Math.round((100 * stats.resisted) / stats.tempted) : null;

  const handleJeVaisCraquer = () => {
    if (typeof navigator !== "undefined" && navigator.vibrate) {
      navigator.vibrate([300, 100, 300, 100, 300]);
    }
    incrementTempted();
    router.push("/urgence");
  };

  const saveWhyStop = () => {
    const user = getUser();
    if (!user) return;
    const text = (whyStopDraft ?? whyStop).trim();
    const updated = {
      ...user,
      profileInfo: { ...user.profileInfo, whyStop: text || undefined },
    };
    saveUser(updated);
    setWhyStop(text);
    setWhyStopDraft(null);
    closeModal();
  };

  const handleToggleActionByTitle = (title: string, fromEvent?: React.MouseEvent) => {
    const aboutToMarkDone = !completedTitles.includes(title);
    if (aboutToMarkDone && isVerseAction(title)) {
      const n = versetsFromActionLabel(title);
      if (n > 0) addVersets(n);
    }
    toggleActionByTitle(title);
    setCompletedTitles(getCompletedActionTitlesForToday());
    const cnt = actionItems.length || actionLabels.length || 3;
    setActionsState(getTodayActionsState(cnt));
    if (aboutToMarkDone) {
      const added = addActionPoint(title);
      if (added) {
        const x = fromEvent?.clientX ?? window.innerWidth / 2;
        const y = fromEvent?.clientY ?? window.innerHeight / 2;
        flyPointToBadge(x, y);
      }
    }
  };

  const handleShareResult = async () => {
    const text = streakDays > 0
      ? `Je suis sur la bonne voie depuis ${streakDays} jour${streakDays > 1 ? "s" : ""} avec StopHaram. Rejoins-moi ! ${APP_URL}`
      : `Je reprends le contrôle avec StopHaram. Rejoins-moi ! ${APP_URL}`;
    const ok = await shareWithNative({ title: "StopHaram", text, url: APP_URL });
    if (!ok) await copyToClipboard(text);
    closeModal();
  };

  return (
    <div className="flex w-full flex-col gap-3 px-4 pb-20 text-white">
      {/* La lune se remplit avec les jours sans rechute */}
      <section className="relative px-1 pb-1 pt-2">
        <div className="moon-rise absolute -right-1 top-1 h-[min(43vw,172px)] w-[min(43vw,172px)] drop-shadow-[0_0_44px_rgba(247,232,192,0.28)]" aria-hidden>
          <Moon part={streakMs / 86_400_000 / DEFI_JOURS} className="h-full w-full" />
        </div>
        <div className="relative">
          <p className="max-w-[60%] break-words text-[15px] text-white/80">{name ? `Salam ${name}` : "Salam"}</p>
          <p className="mt-1 text-[clamp(40px,13vw,54px)] font-semibold leading-[1.02] tracking-[-0.045em] tabular-nums">{formatStreak(streakDays)}</p>
          <p className="mt-1.5 text-[15px] font-medium text-moon">sans rechute</p>
          <p className="mt-0.5 text-[13px] tabular-nums text-white/65">
            {elapsed.days > 0 && `${elapsed.days}j `}
            {String(elapsed.hours).padStart(2, "0")}h {String(elapsed.minutes).padStart(2, "0")}min {String(elapsed.seconds).padStart(2, "0")}s
          </p>
          <div className="mt-4 flex items-center gap-2">
            <button type="button" onClick={() => openModal("statut")} aria-label={`Mon statut : ${currentStatut.label}`} className="flex min-h-11 items-center gap-2 rounded-full bg-[#0d1526]/70 pl-3 pr-4 text-sm font-medium backdrop-blur-sm active:bg-raised">
              <Icon e={currentStatut.emoji} className="h-5 w-5 text-emerald-300" />
              <span>{currentStatut.label}</span>
              {nextStatut && (
                <span className="h-1.5 w-10 overflow-hidden rounded-full bg-white/15" aria-hidden>
                  <span className="block h-full rounded-full bg-emerald-400" style={{ width: `${Math.max(8, toNext * 100)}%` }} />
                </span>
              )}
            </button>
            <button type="button" onClick={() => openModal("partage")} aria-label="Partager mon résultat" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0d1526]/70 text-white/85 backdrop-blur-sm active:bg-raised">
              <ShareNetwork className="h-5 w-5" aria-hidden />
            </button>
          </div>
        </div>
        {challengeDay > 0 && (
          <button type="button" onClick={() => router.push("/parcours")} className="relative mt-4 block w-full pb-1 text-left">
            <span className="mb-2 flex items-center justify-between text-[13px]">
              <span className="font-medium text-white/90">Défi 30 jours</span>
              <span className="tabular-nums text-white/70">Jour {challengeDay}/{DEFI_JOURS} · Niveau {getLevelFromDay(challengeDay)}</span>
            </span>
            <DefiBar day={challengeDay} status={defiStatus} />
          </button>
        )}
      </section>

      {/* Toujours sous le pouce, même en faisant défiler */}
      <div className="pointer-events-none fixed inset-x-0 bottom-16 z-20 mx-auto max-w-[420px] bg-gradient-to-t from-night from-55% to-transparent px-4 pb-2.5 pt-7">
        <button
          type="button"
          onClick={handleJeVaisCraquer}
          className="pointer-events-auto flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-full bg-red-500 px-5 text-[#2b0d07] active:scale-[0.98] transition"
        >
          <Icon e="🆘" className="h-6 w-6" weight="fill" />
          <span className="whitespace-nowrap text-base font-semibold">Je vais craquer</span>
          <span className="whitespace-nowrap text-xs font-medium max-[345px]:hidden">Ô Allah, aide-moi</span>
        </button>
      </div>

      {modal === "statut" && (
        <Sheet title="Mes statuts" onClose={closeModal}>
          <ul className="space-y-1.5">
            {STATUTS.map((s) => {
              const unlocked = isStatutUnlocked(s, streakDays);
              const current = s.id === currentStatut.id;
              return (
                <li key={s.id} className={`flex min-h-12 items-center gap-3 rounded-2xl px-3 py-1.5 ${current ? "bg-raised ring-1 ring-moon/60" : "bg-white/[0.04]"}`}>
                  <Icon e={unlocked ? s.emoji : "🔒"} className={`h-6 w-6 ${unlocked ? "text-emerald-300" : "text-white/45"}`} />
                  <span className={`flex-1 text-sm font-semibold ${unlocked ? "text-white" : "text-white/65"}`}>{s.label}</span>
                  <span className="text-xs text-white/65">{current ? "Statut actuel" : `${s.minDays} jour${s.minDays > 1 ? "s" : ""}`}</span>
                </li>
              );
            })}
          </ul>
        </Sheet>
      )}

      {modal === "partage" && (
        <Sheet title="Partage ton résultat" onClose={closeModal}>
          <p className="mb-4 text-sm leading-relaxed text-white/85">
            Envoie ton avancée à tes proches : ça te motive et peut encourager quelqu&apos;un à te rejoindre sur le chemin.
          </p>
          <button type="button" onClick={handleShareResult} className={BTN}>Partager maintenant</button>
        </Sheet>
      )}

      {/* Actions du jour */}
      {challengeDay === 0 ? (
        <section className={`${CARD} p-5`}>
          <p className="text-xl font-semibold">Prêt à commencer ?</p>
          <p className="mb-4 mt-1 text-sm text-white/80">Ton plan est prêt. Lance ton défi de 30 jours pour débloquer tes actions du jour.</p>
          <button type="button" onClick={() => router.push("/parcours")} className={BTN}>Aller dans Parcours</button>
        </section>
      ) : (
        <section>
          <div className="flex items-center justify-between px-1 pb-2.5 pt-1">
            <h1 className="text-lg font-semibold">{mine.length} actions du jour</h1>
            <span className={`text-[13px] font-medium tabular-nums ${dayDone ? "text-emerald-300" : "text-white/70"}`}>
              {dayDone ? "Journée validée ✓" : `${mine.filter(({ item }) => isActionDoneToday(item.title, item.desc)).length}/${mine.length} faites`}
            </span>
          </div>
          <div className={`${CARD} divide-y divide-white/[0.07] overflow-hidden`}>
            {(allShown ? mine : mine.slice(0, 5)).map(({ item, i }, n) => {
              const done = isActionDoneToday(item.title, item.desc);
              return (
                <button key={i} type="button" onClick={() => openModal(`action-${i}`)} className="flex min-h-[62px] w-full items-center gap-3.5 px-4 py-2.5 text-left active:bg-white/[0.05] transition">
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${done ? "bg-emerald-400 text-emerald-950" : "border-2 border-moon/55 text-moon"}`} aria-hidden>{done ? "✓" : n + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-[15px] leading-snug ${done ? "text-white/60 line-through decoration-white/30" : "text-white"}`}>{item.title}</span>
                    {item.sin && user && <span className="mt-0.5 block text-[13px] text-white/60">{getSinLabel(item.sin, user)}</span>}
                  </span>
                  <Chevron />
                </button>
              );
            })}
          </div>
          {mine.length > 5 && !allShown && (
            <button type="button" onClick={() => setAllShown(true)} className="mt-1 min-h-11 w-full text-sm font-medium text-moon">Voir les {mine.length - 5} autres</button>
          )}
          <div className="mt-2.5 grid grid-cols-2 gap-2.5">
            {common.map(({ item, i }) => {
              const done = isActionDoneToday(item.title, item.desc);
              return (
                <button key={i} type="button" onClick={() => openModal(`action-${i}`)} className={`${CARD} flex min-h-[60px] items-center gap-2.5 px-3.5 py-2 text-left active:bg-raised transition`}>
                  <Icon e={done ? "✅" : item.title === "Invocations du matin" ? "🌅" : "🌙"} className={`h-7 w-7 ${done ? "text-emerald-300" : "text-moon"}`} weight={done ? "fill" : "duotone"} />
                  <span className={`text-[13px] leading-tight ${done ? "text-white/60" : "text-white"}`}>{item.title}{done && <span className="sr-only"> : faites</span>}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Raccourcis */}
      <section className={`${CARD} grid grid-cols-3 p-1.5`} aria-label="Raccourcis">
        {([
          ["📖", "Quiz du jour", () => openModal("quiz")],
          ["🕌", "Prières", () => openModal("prieres")],
          ["💝", sadaqaDoneToday ? "Sadaqa ✓" : "Sadaqa", () => router.push("/sadaqa")],
          ["🎯", "Mon but", () => openModal("but")],
          ["🏆", "Mes victoires", () => openModal("victoires")],
          ["🤝", "Inviter", () => openModal("inviter")],
        ] as const).map(([icon, label, go]) => (
          <button key={label} type="button" onClick={go} className="flex min-h-[78px] flex-col items-center justify-center gap-1.5 rounded-2xl px-1 active:bg-raised transition">
            <Icon e={icon} className="h-7 w-7 text-violet-200" />
            <span className="text-[13px] text-white/90">{label}</span>
          </button>
        ))}
      </section>

      {modal === "quiz" && <Sheet title="Quiz du jour" onClose={closeModal}><QuizLudiqueBlock /></Sheet>}
      {modal === "prieres" && <Sheet title="Horaires de prière" onClose={closeModal}><PrayerTimesCard /></Sheet>}
      {modal === "inviter" && (
        <Sheet title="Inviter un proche" onClose={closeModal}>
          <ShareCard
            description="StopHaram est plus facile à tenir à deux. Invite quelqu'un à rejoindre les Stopprs et faites le chemin ensemble."
            shareTitle="StopHaram"
            shareText={`Je viens de commencer StopHaram. Rejoins-moi et on se fait un défi à 2 pour reprendre le contrôle.\n➡️ Installe l'app ici : ${APP_URL}`}
            primaryLabel="Partager l'invitation"
            secondaryLabel="Copier le message"
            copyLinkLabel="Copier le lien"
          />
        </Sheet>
      )}
      {modal === "but" && (
        <Sheet title="Mon but" onClose={closeModal}>
          <label htmlFor="mon-but" className="mb-2 block text-sm text-white/75">Mon but en arrêtant mes péchés est…</label>
          <textarea
            id="mon-but"
            value={whyStopDraft ?? whyStop}
            onChange={(e) => setWhyStopDraft(e.target.value)}
            placeholder="Ex. me rapprocher d'Allah et devenir une meilleure personne."
            rows={4}
            className="mb-3 w-full resize-none rounded-2xl bg-raised px-4 py-3 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
          />
          <button type="button" onClick={saveWhyStop} className={BTN}>Enregistrer</button>
        </Sheet>
      )}
      {modal === "victoires" && (
        <Sheet title="Tes victoires face à la tentation" onClose={closeModal}>
          <div className="grid grid-cols-2 gap-2">
            <Stat value={stats.tempted} label="fois tenté" tone="text-amber-200" />
            <Stat value={stats.resisted} label="fois résisté" tone="text-emerald-200" />
          </div>
          <p className="mt-4 text-center text-sm text-white/75">
            {ratio !== null ? <>Tu tiens bon dans <strong className="text-emerald-300">{ratio}%</strong> des cas.</> : "Tu n'as pas encore eu besoin d'aide, continue comme ça."}
          </p>
          <p className="mt-2 text-center text-sm text-white/60">Allah voit tes efforts, même ceux que personne ne voit.</p>
        </Sheet>
      )}

      {/* Modal détail action — explication + bouton Validée */}
      {selectedActionIndex !== null && (() => {
        const u = getUser();
        const itemsToShow = shownItems(actionItems, actionLabels);
        const item = itemsToShow[selectedActionIndex];
        if (!item) return null;
        const isDhikr = /dhikr|invocation/i.test(item.title);
        const foisTarget = getFoisTarget(item.title, item.desc ?? "");
        const foisCount = foisTarget != null ? (dhikrFoisCount ?? getDhikrFoisCount(item.title)) : 0;
        const done = isActionDoneToday(item.title, item.desc);
        const sinLabel = item.sin && u ? getSinLabel(item.sin, u) : null;
        return (
          <Sheet title={item.title} onClose={closeModal}>
              <div className="mb-4">
                {sinLabel && (
                  <p className="text-emerald-200/80 text-sm mb-3">{sinLabel}</p>
                )}
                <div className="prose prose-invert prose-sm max-w-none mb-5">
                  <p className="text-white/90 leading-relaxed">
                    {item.desc ?? "Accomplis cette action avec sincérité pour te rapprocher d'Allah."}
                  </p>
                </div>
                {(() => {
                  const { text, ref } = getVerseOuHadithPourAction(
                    item.title,
                    item.desc,
                    selectedActionIndex
                  );
                  return (
                    <blockquote className="border-l-4 border-emerald-500/50 pl-4 py-2 text-white/70 text-sm italic">
                      « {text} » {ref}
                    </blockquote>
                  );
                })()}
              </div>
              <div className="flex flex-col gap-2">
                {done ? (
                  <>
                    <button
                      type="button"
                      onClick={() => closeModal()}
                      className="w-full rounded-xl bg-emerald-500/30 py-3.5 text-emerald-200 font-semibold"
                    >
                      ✓ Validée
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (item.title === "Invocations du matin") {
                          if (typeof window !== "undefined") {
                            resetDhikrMatinCountsForToday();
                            setDhikrDoneToday(false);
                            setDhikrMatinCounts(getDhikrMatinCountsForToday());
                          }
                        } else if (item.title === "Invocations avant de dormir") {
                          if (typeof window !== "undefined") {
                            resetDhikrSoirCountsForToday();
                            setDhikrSoirDoneToday(false);
                            setDhikrSoirCounts(getDhikrSoirCountsForToday());
                          }
                        } else if (foisTarget != null) {
                          if (typeof window !== "undefined") {
                            resetDhikrFoisCount(item.title);
                            setDhikrFoisCount(0);
                          }
                          handleToggleActionByTitle(item.title);
                        } else {
                          handleToggleActionByTitle(item.title);
                        }
                        if (!isDayDone(actionItems)) {
                          unvalidateDefiDay(getDefiDay());
                          setDefiStatus(getDefiDaysStatus());
                          void publishProgress();
                        }
                        closeModal();
                      }}
                      className="w-full rounded-xl bg-raised py-2.5 text-white/70 text-sm font-medium hover:bg-white/15 hover:text-white/90 transition-colors"
                    >
                      Recommencer cette action
                    </button>
                  </>
                ) : item.title === "Invocations du matin" ? (
                  <div className="space-y-3">
                    <p className="text-white/70 text-sm">
                      Compteur (33/33/34), invocations (Âyatu-l-Kursî, phonétique, audio…) : tout sur une seule page.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        router.replace("/dhikr/matin");
                      }}
                      className={BTN}
                    >
                      Ouvrir les invocations du matin
                    </button>
                  </div>
                ) : item.title === "Invocations avant de dormir" ? (
                  <div className="space-y-3">
                    <p className="text-white/70 text-sm">
                      Compteur (33/33/34), invocations avant de dormir (Âyatu-l-Kursî, phonétique…) : tout sur une seule page.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        router.replace("/dhikr/soir");
                      }}
                      className={BTN}
                    >
                      Ouvrir les invocations avant de dormir
                    </button>
                  </div>
                ) : foisTarget != null ? (
                  <div className="space-y-3">
                    <p className="text-white/70 text-sm">Touche pour compter (vibration à chaque touche).</p>
                    <button
                      type="button"
                      onClick={(e) => {
                        if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(50);
                        const next = incrementDhikrFoisCount(item.title, foisTarget);
                        setDhikrFoisCount(next);
                        if (next >= foisTarget) {
                          setCompletedTitles((prev) =>
                            prev.includes(item.title) ? prev : [...prev, item.title]
                          );
                          handleToggleActionByTitle(item.title, e);
                        }
                      }}
                      disabled={done}
                      className={`w-full rounded-2xl border min-h-20 px-5 flex items-center justify-between transition-colors ${
                        done
                          ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-200"
                          : "bg-white/10 border-white/20 text-white hover:bg-white/15 active:scale-[0.98]"
                      }`}
                    >
                      <span className="text-white/70 text-sm">Touche pour compter</span>
                      <span className="tabular-nums font-bold text-lg">
                        {foisCount}<span className="text-white/50 font-normal">/{foisTarget}</span>
                      </span>
                    </button>
                  </div>
                ) : isDhikr ? (
                  <button
                    type="button"
                    onClick={() => {
                      router.replace("/dhikr/matin");
                    }}
                    className={BTN}
                  >
                    Aller au dhikr
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      handleToggleActionByTitle(item.title, e);
                      closeModal();
                    }}
                    className={BTN}
                  >
                    C&apos;est fait ✓
                  </button>
                )}
              </div>
          </Sheet>
        );
      })()}
    </div>
  );
}
