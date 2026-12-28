"use client";

import { useState, useEffect, useCallback } from "react";
import {
  getChallengeProgress,
  computeCommunityScore,
  publishProgress,
  type ChallengeProgress,
} from "@/lib/challengeProgress";
import { useUrlStep } from "@/lib/nav";
import { BTN, BTN_SOFT, CARD, Chevron, Fold, Sheet, Stat, Tabs } from "@/components/ui";
import { updateLastRoute } from "@/lib/authState";

const INSTAGRAM_URL = process.env.NEXT_PUBLIC_INSTAGRAM_URL?.trim() || "https://www.instagram.com/stopharam.app/";

type MainTab = "communaute" | "partenaires";

/** Partenaires de confiance par domaine — bien-être du musulman. */
const PARTENAIRES_PAR_DOMAINE: Array<{
  id: string;
  label: string;
  emoji: string;
  description: string;
  liens: Array<{ nom: string; url: string; description?: string; logo?: string }>;
}> = [
  {
    id: "librairies",
    label: "Librairies",
    emoji: "📚",
    description: "Sites de confiance pour livres islamiques, Coran, ouvrages de référence.",
    liens: [
      {
        nom: "Maktaba Tawhid",
        url: "https://maktaba-tawhid.com/fr/",
        description: "Boutique islamique en ligne — livres, Coran, vêtements, médecine prophétique.",
        logo: "/partners/maktaba-tawhid.png",
      },
    ],
  },
  {
    id: "sante",
    label: "Santé",
    emoji: "🩺",
    description: "Ressources santé, bien-être physique et mental, conseils fiables.",
    liens: [
      {
        nom: "La Médecine Prophétique",
        url: "https://www.medecine-prophetique.com/",
        description: "Un mode de vie sain — médecine prophétique, formations, consultations.",
        logo: "/partners/medecine-prophetique.png",
      },
    ],
  },
  {
    id: "nourriture",
    label: "Nourriture halal",
    emoji: "🥗",
    description: "Restaurants, épiceries et produits halal de confiance.",
    liens: [
      {
        nom: "Tawakkoul",
        url: "https://www.tawakkoul.com/",
        description: "App qui référence les restaurants à viande halal certifiée.",
        logo: "/partners/tawakkoul.png",
      },
    ],
  },
];

type LeaderboardEntry = {
  is_me: boolean;
  display_name: string;
  instagram_handle: string | null;
  score: number;
  streak_days: number;
  completed_at: string | null;
};

type MyEntry = {
  display_name: string;
  instagram_handle: string | null;
  score: number;
  streak_days: number;
  completed_at: string | null;
  consent_public: boolean;
  eligible_for_draw: boolean;
  draw_month: string | null;
  updated_at?: string;
} | null;

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
    >
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
    </svg>
  );
}

function LeaderboardSkeleton() {
  return (
    <div className="space-y-2">
      {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
        <div
          key={i}
          className="h-12 rounded-xl bg-white/5 border border-white/10 animate-pulse"
        />
      ))}
    </div>
  );
}

const FIELD = "mt-1 w-full rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-base text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-emerald-400/50";

export default function CommunityPage() {
  const [mainTab, setMainTab] = useState<MainTab>("communaute");
  const [progress, setProgress] = useState<ChallengeProgress | null>(null);
  const [myEntry, setMyEntry] = useState<MyEntry>(null);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);
  const [leaderboardError, setLeaderboardError] = useState<string | null>(null);
  const { value: sheet, open: openSheet, close: closeSheet } = useUrlStep("voir");

  const [displayName, setDisplayName] = useState("");
  const [instagramHandle, setInstagramHandle] = useState("");
  const [consentPublic, setConsentPublic] = useState(false);

  const [saving, setSaving] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [joiningDraw, setJoiningDraw] = useState(false);
  const [toast, setToast] = useState<{ message: string; error?: boolean } | null>(null);

  const refreshProgress = useCallback(() => {
    const p = getChallengeProgress();
    setProgress(p);
  }, []);

  useEffect(() => {
    updateLastRoute("/community");
    refreshProgress();
  }, [refreshProgress]);

  useEffect(() => {
    fetch("/api/community/entry")
      .then((r) => r.json())
      .then((data) => {
        const entry = data?.entry ?? null;
        setMyEntry(entry);
        if (entry) {
          setDisplayName(entry.display_name || "");
          setInstagramHandle(entry.instagram_handle ? `@${entry.instagram_handle}` : "");
          setConsentPublic(!!entry.consent_public);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLeaderboardLoading(true);
    setLeaderboardError(null);
    publishProgress()
      .then(() => fetch("/api/community/leaderboard"))
      .then((r) => {
        if (!r.ok) throw new Error("Erreur réseau");
        return r.json();
      })
      .then((data) => {
        setEntries(Array.isArray(data?.entries) ? data.entries : []);
      })
      .catch(() => {
        setLeaderboardError("Impossible de charger le classement — réessaie.");
        setEntries([]);
      })
      .finally(() => setLeaderboardLoading(false));
  }, [myEntry?.updated_at]);

  const showToast = (message: string, error?: boolean) => {
    setToast({ message, error });
    setTimeout(() => setToast(null), 3000);
  };

  /** Enregistre le profil et le score du moment. */
  const saveEntry = async (name: string, isPublic: boolean): Promise<boolean> => {
    const current = getChallengeProgress();
    setProgress(current);
    try {
      const res = await fetch("/api/community/entry", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          display_name: name,
          instagram_handle: instagramHandle.trim() || null,
          score: computeCommunityScore(current),
          streak_days: current.streakDays,
          completed_at: current.isCompleted ? current.lastDayCompletedAt : null,
          consent_public: isPublic,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data.error || "Erreur lors de l'enregistrement", true);
        return false;
      }
      setMyEntry(data.entry);
      return true;
    } catch {
      showToast("Pas de connexion internet. Réessaie.", true);
      return false;
    }
  };

  const handleSaveProfile = async () => {
    const name = displayName.trim();
    if (name.length < 3 || name.length > 20) {
      showToast("Le pseudo doit faire entre 3 et 20 caractères.", true);
      return;
    }
    setSaving(true);
    if (await saveEntry(name, consentPublic)) {
      showToast("Profil enregistré.");
      closeSheet();
    }
    setSaving(false);
  };

  const handleWithdraw = async () => {
    setWithdrawing(true);
    try {
      const res = await fetch("/api/community/entry", { method: "DELETE" });
      if (!res.ok) throw new Error();
      showToast("Tu as été retiré du classement.");
      setConsentPublic(false);
      setInstagramHandle("");
      setMyEntry(null);
      setEntries((prev) => prev.filter((e) => !e.is_me));
    } catch {
      showToast("Erreur. Réessaie.", true);
    } finally {
      setWithdrawing(false);
    }
  };

  const handleJoinDraw = async () => {
    setJoiningDraw(true);
    try {
      const res = await fetch("/api/community/join-draw", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data?.error || "Erreur", true);
        return;
      }
      showToast("Tu participes au tirage ce mois.");
      setMyEntry((prev) =>
        prev ? { ...prev, eligible_for_draw: true, draw_month: data?.draw_month ?? null } : null
      );
    } finally {
      setJoiningDraw(false);
    }
  };

  const score = progress ? computeCommunityScore(progress) : 0;
  const canJoinDraw =
    progress &&
    progress.streakDays >= 30 &&
    consentPublic &&
    (instagramHandle.replace(/^@/, "").trim() || "").length > 0 &&
    !myEntry?.eligible_for_draw;

  return (
    <div className="flex w-full flex-col gap-3 px-4 pb-4 text-white">
      <Tabs value={mainTab} onChange={setMainTab} items={[["communaute", "Communauté"], ["partenaires", "Partenaires"]] as const} />

      {mainTab === "partenaires" ? (
        <section className="space-y-2">
          <p className="px-1 text-sm text-white/70">Des sites de confiance, en phase avec ton bien-être.</p>
          {PARTENAIRES_PAR_DOMAINE.map((domaine, i) => (
            <Fold key={domaine.id} title={domaine.label} note={domaine.description} icon={domaine.emoji} open={i === 0}>
              <ul className="space-y-2">
                {domaine.liens.map((lien, i) => (
                  <li key={i}>
                    <a
                      href={lien.url}
                      target={lien.url.startsWith("http") ? "_blank" : undefined}
                      rel={lien.url.startsWith("http") ? "noopener noreferrer" : undefined}
                      className="flex items-center gap-3 rounded-xl bg-white/5 border border-white/10 px-4 py-3 hover:bg-white/10 transition-colors"
                    >
                      {lien.logo && (
                        <img
                          src={lien.logo}
                          alt=""
                          className="h-10 w-10 shrink-0 rounded-lg object-contain bg-emerald-950/50"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <span className="text-emerald-200 font-medium text-sm">{lien.nom}</span>
                        {lien.description && (
                          <span className="text-white/50 text-xs mt-0.5 block">{lien.description}</span>
                        )}
                      </div>
                    </a>
                  </li>
                ))}
              </ul>
            </Fold>
          ))}
        </section>
      ) : (
        <>
          <section>
            <h1 className="sr-only">Communauté</h1>
            <h2 className="mb-2 px-1 text-[15px] font-bold">Mon score</h2>
            <div className="grid grid-cols-3 gap-2">
              <Stat value={score} label="points" tone="text-amber-200" />
              <Stat value={`${progress?.completedDays ?? 0}/30`} label="jours validés" />
              <Stat
                value={!progress?.challengeDay ? "⏳" : progress.challengeDay > 30 || progress.isCompleted ? "🏁" : "🔥"}
                label={!progress?.challengeDay ? "Pas commencé" : progress.challengeDay > 30 || progress.isCompleted ? "Terminé" : "En cours"}
              />
            </div>
          </section>

          <button type="button" onClick={() => openSheet("profil")} className={`flex min-h-14 w-full items-center gap-3 rounded-2xl px-4 text-left ${myEntry?.consent_public ? "border border-white/10 bg-white/[0.06]" : "border border-amber-400/40 bg-amber-500/20"}`}>
            <span className="text-xl" aria-hidden>{myEntry?.consent_public ? "👤" : "🏅"}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-semibold">{myEntry?.consent_public ? myEntry.display_name : "Rejoindre le classement"}</span>
              <span className="block text-xs text-white/70">{myEntry?.consent_public ? "Tu es dans le classement. Ton score se met à jour tout seul." : "Choisis un pseudo, aucun email n'est affiché."}</span>
            </span>
            <Chevron />
          </button>

          <section className={`${CARD} p-3`}>
            <h2 className="mb-2 px-1 text-[15px] font-bold">Classement du défi 30 jours</h2>
            <div className="max-h-[46dvh] overflow-y-auto overscroll-contain">
            {leaderboardLoading && <LeaderboardSkeleton />}
            {!leaderboardLoading && leaderboardError && (
              <p className="text-amber-200/90 text-sm py-4">{leaderboardError}</p>
            )}
            {!leaderboardLoading && !leaderboardError && entries.length === 0 && (
              <p className="text-white/50 text-sm py-4">Aucun participant pour l&apos;instant.</p>
            )}
            {!leaderboardLoading && !leaderboardError && entries.length > 0 && (
              <ul className="space-y-2">
                {entries.map((e, i) => (
                  <li
                    key={i}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2 ${
                      e.is_me ? "bg-amber-500/20 border border-amber-400/40" : "bg-white/5 border border-white/10"
                    }`}
                  >
                    <span className="w-6 text-white/70 text-sm font-medium">
                      {i + 1 === 1 ? "🥇" : i + 1 === 2 ? "🥈" : i + 1 === 3 ? "🥉" : i + 1}
                    </span>
                    <span className="flex-1 text-white font-medium truncate">{e.display_name}</span>
                    <span className="text-amber-200/90 text-sm font-semibold">{e.score}</span>
                    {e.completed_at && (
                      <span className="text-emerald-400/90 text-xs">Terminé</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
            </div>
          </section>

          <button type="button" onClick={() => openSheet("cadeaux")} className={`${CARD} flex min-h-14 w-full items-center gap-3 px-4 text-left`}>
            <span className="text-xl" aria-hidden>🎁</span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold">Tirage cadeaux du mois</span>
              <span className="block text-xs text-white/70">{myEntry?.eligible_for_draw ? "Tu participes ce mois ✅" : "Vêtements, Coran, sadaqa…"}</span>
            </span>
            <Chevron />
          </button>
        </>
      )}

      {sheet === "profil" && (
        <Sheet title="Mon profil communauté" onClose={() => closeSheet()}>
          <div className="space-y-3">
            <label className="block text-sm text-white/75">
              Pseudo (3 à 20 caractères)
              <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="ex : AbdErrahman" maxLength={20} className={FIELD} />
            </label>
            <label className="block text-sm text-white/75">
              Instagram (optionnel)
              <input type="text" value={instagramHandle} onChange={(e) => setInstagramHandle(e.target.value)} placeholder="@pseudo" className={FIELD} />
            </label>
            <label className="flex min-h-11 cursor-pointer items-center gap-3">
              <input type="checkbox" checked={consentPublic} onChange={(e) => setConsentPublic(e.target.checked)} className="h-5 w-5 accent-emerald-400" />
              <span className="text-sm text-white/90">J&apos;accepte d&apos;apparaître dans le classement</span>
            </label>
            <button type="button" onClick={handleSaveProfile} disabled={saving || displayName.trim().length < 3 || displayName.trim().length > 20} className={BTN}>
              {saving ? "Enregistrement…" : "Enregistrer"}
            </button>
            {myEntry?.consent_public && (
              <button type="button" onClick={handleWithdraw} disabled={withdrawing} className={BTN_SOFT}>{withdrawing ? "…" : "Me retirer du classement"}</button>
            )}
          </div>
        </Sheet>
      )}

      {sheet === "cadeaux" && (
        <Sheet title="Tirage cadeaux du mois" onClose={() => closeSheet()}>
          <p className="mb-3 text-sm leading-relaxed text-white/85">
            Chaque fin de mois, tirage au sort parmi le TOP 20 ayant terminé le défi. Lots : vêtements islamiques, Coran, sadaqa, etc.
          </p>
          {myEntry?.eligible_for_draw ? (
            <p className="mb-3 rounded-2xl bg-emerald-500/20 px-4 py-3 text-center text-sm font-semibold text-emerald-200">Tu participes au tirage ce mois ✅</p>
          ) : canJoinDraw ? (
            <button type="button" onClick={handleJoinDraw} disabled={joiningDraw} className={`${BTN} mb-3`}>{joiningDraw ? "…" : "Participer au tirage"}</button>
          ) : (
            <p className="mb-3 rounded-2xl bg-white/[0.06] px-4 py-3 text-sm text-white/75">
              Pour participer : termine les 30 jours, accepte d&apos;apparaître dans le classement et renseigne ton Instagram.
            </p>
          )}
          {INSTAGRAM_URL && (
            <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-600 text-sm font-semibold text-white">
              <InstagramIcon className="h-5 w-5" />
              Voir sur Instagram
            </a>
          )}
        </Sheet>
      )}

      {toast && (
        <div
          className={`fixed bottom-24 left-1/2 -translate-x-1/2 z-[60] rounded-full px-4 py-2 shadow-lg text-sm font-medium ${
            toast.error ? "bg-red-500/90 text-white" : "bg-emerald-500/90 text-white"
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
