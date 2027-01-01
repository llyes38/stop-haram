"use client";

import Icon from "@/components/Icon";
import { BTN, BTN_SOFT, CARD } from "@/components/ui";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useUrlStep } from "@/lib/nav";
import {
  getUser,
  ensureUserDefaults,
  saveUser,
  getDayNumber,
  getSinLabel,
  getScoreLabel,
  hasDefiStarted,
} from "@/lib/storage";
import type {
  StopHaramUser,
  SituationFamiliale,
  StatutPro,
  Genre,
  PratiqueJour,
  Voilee,
  TypeLogement,
  Converti,
} from "@/lib/storage";
import { generatePlan, ACTION_1, needsAIActionsForCustomSin } from "@/lib/programEngine";
import { compressImageToBase64 } from "@/lib/profilePhoto";
import { setProfile } from "@/lib/authState";
import type { SelectedSin } from "@/lib/storage";
import { APP_URL, canShare, shareWithNative, copyToClipboard } from "@/lib/share";
import { useAuthStatus } from "@/components/auth/AuthProvider";
import SubscriptionCard from "@/components/SubscriptionCard";
import { isTrialEmail } from "@/lib/trial";

type Tab = "profil" | "objectifs" | "plan";
type View = "list" | Tab;

function CardRow({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
}) {
  const Wrapper = onClick ? "button" : "div";
  return (
    <Wrapper
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className="flex min-h-[52px] w-full items-center gap-2 px-3 text-left active:bg-white/10 transition-colors"
    >
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-violet-200`}>{icon}</span>
      <span className="flex-1 text-[15px] text-white">{label}</span>
      {onClick && (
        <svg className="h-5 w-5 text-white/40 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      )}
    </Wrapper>
  );
}

const GENRES: { value: Genre; label: string }[] = [
  { value: "", label: "Ne pas préciser" },
  { value: "homme", label: "Homme" },
  { value: "femme", label: "Femme" },
];

const SITUATIONS: { value: SituationFamiliale; label: string }[] = [
  { value: "", label: "Ne pas préciser" },
  { value: "celibataire", label: "Célibataire" },
  { value: "marie", label: "Marié(e)" },
  { value: "divorce", label: "Divorcé(e)" },
  { value: "veuf", label: "Veuf(ve)" },
  { value: "autre", label: "Autre" },
];

const STATUTS: { value: StatutPro; label: string }[] = [
  { value: "", label: "Ne pas préciser" },
  { value: "etudiant", label: "Étudiant(e)" },
  { value: "activite", label: "En activité" },
  { value: "sans_emploi", label: "Sans emploi" },
  { value: "retraite", label: "Retraité(e)" },
  { value: "autre", label: "Autre" },
];

const PRIE_OPTIONS: { value: PratiqueJour; label: string }[] = [
  { value: "", label: "Ne pas préciser" },
  { value: "oui", label: "Oui, régulièrement" },
  { value: "parfois", label: "Parfois / irrégulièrement" },
  { value: "non", label: "Non" },
];

const VOILEE_OPTIONS: { value: Voilee; label: string }[] = [
  { value: "", label: "Ne pas préciser" },
  { value: "oui", label: "Oui" },
  { value: "non", label: "Non" },
];

const LOGEMENT_OPTIONS: { value: TypeLogement; label: string }[] = [
  { value: "", label: "Ne pas préciser" },
  { value: "seul", label: "Seul(e)" },
  { value: "famille", label: "En famille" },
  { value: "colocation", label: "En colocation" },
];

const CONVERTI_OPTIONS: { value: Converti; label: string }[] = [
  { value: "", label: "Ne pas préciser" },
  { value: "oui", label: "Oui" },
  { value: "non", label: "Non (musulman de naissance)" },
];

const selectStyle = {
  backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='rgba(255,255,255,0.5)'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'/%3E%3C/svg%3E\")",
};


const VIEWS: View[] = ["profil", "objectifs", "plan"];

export default function AccountPage() {
  const router = useRouter();
  const { user: account, signOut } = useAuthStatus();
  const [user, setUser] = useState<StopHaramUser | null>(null);
  const { value: tabParam, open: openView, close: closeView } = useUrlStep("tab");
  const view: View = VIEWS.find((v) => v === tabParam) ?? "list";
  const tab = view;
  const [toast, setToast] = useState(false);

  const [editName, setEditName] = useState("");
  const [editGenre, setEditGenre] = useState<Genre>("");
  const [editSituation, setEditSituation] = useState<SituationFamiliale>("");
  const [editStatut, setEditStatut] = useState<StatutPro>("");
  const [editAge, setEditAge] = useState("");
  const [editVille, setEditVille] = useState("");
  const [editPrie, setEditPrie] = useState<PratiqueJour>("");
  const [editVoilee, setEditVoilee] = useState<Voilee>("");
  const [editLogement, setEditLogement] = useState<TypeLogement>("");
  const [editConverti, setEditConverti] = useState<Converti>("");
  const [editEnfantsFilles, setEditEnfantsFilles] = useState("");
  const [editEnfantsGarcons, setEditEnfantsGarcons] = useState("");
  const [saved, setSaved] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let u = getUser();
    if (!u || !u.plan?.days?.length) {
      u = ensureUserDefaults(u ? { ...u } : {});
      if (!u.plan?.days?.length) {
        u = { ...u, plan: generatePlan(u) };
        saveUser(u);
      }
    } else if (u.plan && u.selectedSins?.length) {
      u = { ...u, plan: generatePlan(u) };
      saveUser(u);
    }
    
    // S'assurer que actionsPerDay est défini (par défaut 3)
    if (!u.profileInfo?.actionsPerDay) {
      u = {
        ...u,
        profileInfo: {
          ...u.profileInfo,
          actionsPerDay: 3,
        },
      };
      saveUser(u);
    }
    
    setUser(u);
    if (u) {
      setEditName(u.name || "");
      setEditGenre((u.profileInfo?.genre as Genre) ?? "");
      setEditSituation((u.profileInfo?.situation as SituationFamiliale) ?? "");
      setEditStatut((u.profileInfo?.statut as StatutPro) ?? "");
      setEditAge(u.profileInfo?.age != null ? String(u.profileInfo.age) : "");
      setEditVille(u.profileInfo?.ville || "");
      setEditPrie((u.profileInfo?.prie as PratiqueJour) ?? "");
      setEditVoilee((u.profileInfo?.voilee as Voilee) ?? "");
      setEditLogement((u.profileInfo?.logement as TypeLogement) ?? "");
      setEditConverti((u.profileInfo?.converti as Converti) ?? "");
      setEditEnfantsFilles(u.profileInfo?.enfantsFilles != null ? String(u.profileInfo.enfantsFilles) : "");
      setEditEnfantsGarcons(u.profileInfo?.enfantsGarcons != null ? String(u.profileInfo.enfantsGarcons) : "");
    }
  }, []);

  const handleSaveProfil = () => {
    if (!user) return;
    const age = editAge.trim() ? parseInt(editAge, 10) : null;
    const updated: StopHaramUser = {
      ...user,
      name: editName.trim() || user.name,
      profileInfo: {
        ...user.profileInfo,
        genre: editGenre || undefined,
        situation: editSituation || undefined,
        statut: editStatut || undefined,
        age: age != null && !Number.isNaN(age) ? age : undefined,
        ville: editVille.trim() || undefined,
        prie: editPrie || undefined,
        voilee: editGenre === "femme" && editVoilee ? editVoilee : undefined,
        logement: editLogement || undefined,
        converti: editConverti || undefined,
        enfantsFilles: Math.max(0, parseInt(editEnfantsFilles, 10) || 0),
        enfantsGarcons: Math.max(0, parseInt(editEnfantsGarcons, 10) || 0),
      },
    };
    saveUser(updated);
    setUser(updated);
    setProfile({ name: updated.name });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !file.type.startsWith("image/")) return;
    e.target.value = "";
    setPhotoUploading(true);
    try {
      const dataUrl = await compressImageToBase64(file);
      const updated: StopHaramUser = {
        ...user,
        profileInfo: { ...user.profileInfo, profilePhoto: dataUrl },
      };
      saveUser(updated);
      setUser(updated);
    } catch {
      // Silently ignore compression errors
    } finally {
      setPhotoUploading(false);
    }
  };

  const handlePhotoRemove = () => {
    if (!user) return;
    const updated: StopHaramUser = {
      ...user,
      profileInfo: { ...user.profileInfo, profilePhoto: undefined },
    };
    saveUser(updated);
    setUser(updated);
  };

  if (!user) {
    return (
      <div className="w-full flex flex-col px-6 pt-8 pb-8 text-white">
        <p className="text-white/70 text-sm">Chargement du profil…</p>
      </div>
    );
  }

  const dayNum = getDayNumber(user.startDateISO);
  const currentDayIndex = Math.min(Math.max(dayNum - 1, 0), user.plan.days.length - 1);
  const dayPlan = user.plan.days[currentDayIndex];

  const handleShareApp = async () => {
    const shareData = {
      title: "StopHaram",
      text: "Je reprends le contrôle avec StopHaram. Rejoins-moi ! " + APP_URL,
      url: APP_URL,
    };
    if (canShare()) {
      await shareWithNative(shareData);
    } else {
      const ok = await copyToClipboard(`${shareData.text}\n${APP_URL}`);
      if (ok) {
        setToast(true);
        setTimeout(() => setToast(false), 2000);
      }
    }
  };

  const handleSignOut = async () => {
    if (
      isTrialEmail(account?.email) &&
      !confirm("Ton accès d'essai n'a pas d'email. Si tu te déconnectes, tu ne pourras pas y revenir et tes progrès seront perdus. Continuer ?")
    ) return;
    if (await signOut()) return router.replace("/start");
    if (
      confirm("Tes derniers progrès ne sont pas encore sauvegardés (pas de connexion). Te déconnecter quand même ? Ils seront perdus.")
    ) {
      await signOut(true);
      router.replace("/start");
    }
  };

  const handleDeleteData = async () => {
    if (!confirm("Supprimer ton compte et toutes tes données ? C'est définitif, on ne pourra pas les récupérer.")) return;
    try {
      const res = await fetch("/api/account", { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        alert(data.error ?? "Suppression impossible pour le moment. Réessaie.");
        return;
      }
      await signOut(true);
      router.replace("/start");
    } catch {
      alert("Pas de connexion internet. Réessaie.");
    }
  };

  const showBackButton = view !== "list";

  return (
    <div className="flex w-full flex-col px-4 pb-4 pt-1 text-white">
      <header className="mb-3 flex items-center gap-3">
        {showBackButton && (
          <button
            type="button"
            onClick={() => closeView()}
            className="shrink-0 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white/90 hover:bg-white/15 transition-colors"
            aria-label="Retour"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        )}
        <div className="shrink-0">
          {user.profileInfo?.profilePhoto ? (
            <img
              src={user.profileInfo.profilePhoto}
              alt=""
              className="h-12 w-12 rounded-full object-cover border-2 border-white/20"
            />
          ) : (
            <div className="h-12 w-12 rounded-full bg-raised flex items-center justify-center text-white/60 text-xl font-semibold">
              {(user.name || "?")[0]?.toUpperCase()}
            </div>
          )}
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white">{view === "list" ? "Compte" : view === "profil" ? "Mon profil" : view === "objectifs" ? "Objectifs" : "Plan"}</h1>
          {view === "list" && <p className="text-sm text-white/75">Salam {user.name || "toi"}</p>}
        </div>
      </header>

      {view === "list" ? (
        /* === VUE LISTE (cards) === */
        <section className="space-y-3">
          <SubscriptionCard />
          <div className={`${CARD} divide-y divide-white/[0.07] overflow-hidden`}>
              <CardRow
                icon={<Icon e="👤" />}
                label="Mon profil"
                onClick={() => openView("profil")}
              />
              <CardRow
                icon={<Icon e="🎯" />}
                label="Objectifs et péchés"
                onClick={() => openView("objectifs")}
              />
              <CardRow
                icon={<Icon e="📋" />}
                label="Plan et nombre d'actions"
                onClick={() => openView("plan")}
              />
              <CardRow
                icon={<Icon e="🔔" />}
                label="Notifications et prières"
                onClick={() => router.push("/settings/notifications")}
              />
          </div>
          <div className={`${CARD} divide-y divide-white/[0.07] overflow-hidden`}>
              <CardRow
                icon={<Icon e="💡" />}
                label="Comment ça marche ?"
                onClick={() => router.push("/fonctionnement")}
              />
              <CardRow
                icon={<Icon e="✉️" />}
                label="Nous contacter"
                onClick={() => window.location.href = `mailto:contact.stopharam@gmail.com?subject=${encodeURIComponent("Question / Info - StopHaram")}`}
              />
              <CardRow
                icon={<Icon e="🔗" />}
                label="Partager StopHaram"
                onClick={handleShareApp}
              />
          </div>
          <button type="button" onClick={() => void handleSignOut()} className={BTN_SOFT}>Se déconnecter</button>
          <div className="flex flex-wrap items-center justify-center gap-x-4 text-xs text-white/65">
            <button type="button" onClick={() => router.push("/cgu")} className="min-h-9">Conditions d&apos;utilisation</button>
            <button type="button" onClick={() => router.push("/confidentialite")} className="min-h-9">Confidentialité</button>
            <button type="button" onClick={handleDeleteData} className="min-h-9 text-red-300">Supprimer mon compte et mes données</button>
          </div>
          <p className="text-center text-xs text-white/50">{isTrialEmail(account?.email) ? "Accès d'essai, sans email" : account?.email}</p>
        </section>
      ) : (
        /* === CONTENU ONDLET (profil, objectifs, plan, notifications) === */
        <>
      {tab === "profil" && (
        <section className="grid grid-flow-dense grid-cols-2 gap-3">
          {/* Photo de profil */}
          <div className="col-span-2 flex items-center gap-4">
            <div className="relative">
              {user.profileInfo?.profilePhoto ? (
                <img
                  src={user.profileInfo.profilePhoto}
                  alt="Photo de profil"
                  className="h-16 w-16 rounded-full object-cover border-2 border-white/20"
                />
              ) : (
                <div className="h-16 w-16 rounded-full bg-white/10 border-2 border-white/20 flex items-center justify-center text-white/40 text-2xl">
                  <Icon e="👤" />
                </div>
              )}
              {photoUploading && (
                <div className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center">
                  <span className="text-white text-xs">…</span>
                </div>
              )}
            </div>
            <div className="flex flex-1 flex-wrap gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoSelect}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={photoUploading}
                className="rounded-xl bg-raised px-4 py-2 text-moon text-sm font-medium hover:brightness-110 disabled:opacity-50 transition-colors"
              >
                {user.profileInfo?.profilePhoto ? "Changer" : "Prendre une photo"}
              </button>
              {user.profileInfo?.profilePhoto && (
                <button
                  type="button"
                  onClick={handlePhotoRemove}
                  disabled={photoUploading}
                  className="rounded-xl bg-raised px-4 py-2 text-white/70 text-sm font-medium hover:bg-white/15 disabled:opacity-50 transition-colors"
                >
                  Supprimer
                </button>
              )}
              <p className="w-full text-xs text-white/55">Visible par toi seulement</p>
            </div>
          </div>

          {/* Prénom */}
          <div>
            <label className="block text-white/70 text-xs font-medium mb-1.5">Prénom</label>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              placeholder="Ton prénom"
              className="w-full rounded-xl bg-raised px-3 py-2.5 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
            />
          </div>

          {/* Genre */}
          <div>
            <label className="block text-white/70 text-xs font-medium mb-1.5">Genre</label>
            <select
              value={editGenre}
              onChange={(e) => setEditGenre(e.target.value as Genre)}
              className="w-full rounded-xl bg-raised px-3 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-emerald-400/50 appearance-none bg-[length:16px_16px] bg-[right_12px_center] bg-no-repeat"
              style={selectStyle}
            >
              {GENRES.map((o) => (
                <option key={o.value || "x"} value={o.value} className="bg-card text-white">
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          {/* Voilée (seulement si femme) */}
          {editGenre === "femme" && (
            <div>
              <label className="block text-white/70 text-xs font-medium mb-1.5">Voilée</label>
              <select
                value={editVoilee}
                onChange={(e) => setEditVoilee(e.target.value as Voilee)}
                className="w-full rounded-xl bg-raised px-3 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-emerald-400/50 appearance-none bg-[length:16px_16px] bg-[right_12px_center] bg-no-repeat"
                style={selectStyle}
              >
                {VOILEE_OPTIONS.map((o) => (
                  <option key={o.value || "x"} value={o.value} className="bg-card text-white">
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Âge */}
          <div>
            <label className="block text-white/70 text-xs font-medium mb-1.5">Âge (optionnel)</label>
            <input
              type="number"
              min={1}
              max={120}
              value={editAge}
              onChange={(e) => setEditAge(e.target.value)}
              placeholder="Ex. 28"
              className="w-full rounded-xl bg-raised px-3 py-2.5 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-emerald-400/50 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
          </div>

          {/* Enfants */}
          <div className="col-span-2">
            <label className="block text-white/70 text-xs font-medium mb-1.5">As-tu des enfants ? (nombre, 0 si aucun)</label>
            <div className="flex gap-4">
              <div className="flex-1">
                <label htmlFor="enfantsFilles" className="sr-only">Filles</label>
                <input
                  type="number"
                  id="enfantsFilles"
                  min={0}
                  max={20}
                  value={editEnfantsFilles}
                  onChange={(e) => setEditEnfantsFilles(e.target.value)}
                  placeholder="Filles"
                  className="w-full rounded-xl bg-raised px-3 py-2.5 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-emerald-400/50 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
              </div>
              <div className="flex-1">
                <label htmlFor="enfantsGarcons" className="sr-only">Garçons</label>
                <input
                  type="number"
                  id="enfantsGarcons"
                  min={0}
                  max={20}
                  value={editEnfantsGarcons}
                  onChange={(e) => setEditEnfantsGarcons(e.target.value)}
                  placeholder="Garçons"
                  className="w-full rounded-xl bg-raised px-3 py-2.5 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-emerald-400/50 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
              </div>
            </div>
          </div>

          {/* Situation familiale */}
          <div>
            <label className="block text-white/70 text-xs font-medium mb-1.5">Situation familiale</label>
            <select
              value={editSituation}
              onChange={(e) => setEditSituation(e.target.value as SituationFamiliale)}
              className="w-full rounded-xl bg-raised px-3 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-emerald-400/50 appearance-none bg-[length:16px_16px] bg-[right_12px_center] bg-no-repeat"
              style={selectStyle}
            >
              {SITUATIONS.map((o) => (
                <option key={o.value || "x"} value={o.value} className="bg-card text-white">
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          {/* Logement */}
          <div>
            <label className="block text-white/70 text-xs font-medium mb-1.5">Logement</label>
            <select
              value={editLogement}
              onChange={(e) => setEditLogement(e.target.value as TypeLogement)}
              className="w-full rounded-xl bg-raised px-3 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-emerald-400/50 appearance-none bg-[length:16px_16px] bg-[right_12px_center] bg-no-repeat"
              style={selectStyle}
            >
              {LOGEMENT_OPTIONS.map((o) => (
                <option key={o.value || "x"} value={o.value} className="bg-card text-white">
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          {/* Statut */}
          <div>
            <label className="block text-white/70 text-xs font-medium mb-1.5">Statut</label>
            <select
              value={editStatut}
              onChange={(e) => setEditStatut(e.target.value as StatutPro)}
              className="w-full rounded-xl bg-raised px-3 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-emerald-400/50 appearance-none bg-[length:16px_16px] bg-[right_12px_center] bg-no-repeat"
              style={selectStyle}
            >
              {STATUTS.map((o) => (
                <option key={o.value || "x"} value={o.value} className="bg-card text-white">
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          {/* Ville */}
          <div>
            <label className="block text-white/70 text-xs font-medium mb-1.5">Ville (optionnel)</label>
            <input
              type="text"
              value={editVille}
              onChange={(e) => setEditVille(e.target.value)}
              placeholder="Ex. Paris"
              className="w-full rounded-xl bg-raised px-3 py-2.5 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
            />
          </div>

          {/* Prière */}
          <div>
            <label className="block text-white/70 text-xs font-medium mb-1.5">Tu pries ?</label>
            <select
              value={editPrie}
              onChange={(e) => setEditPrie(e.target.value as PratiqueJour)}
              className="w-full rounded-xl bg-raised px-3 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-emerald-400/50 appearance-none bg-[length:16px_16px] bg-[right_12px_center] bg-no-repeat"
              style={selectStyle}
            >
              {PRIE_OPTIONS.map((o) => (
                <option key={o.value || "x"} value={o.value} className="bg-card text-white">
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          {/* Converti */}
          <div>
            <label className="block text-white/70 text-xs font-medium mb-1.5">Converti(e) ?</label>
            <select
              value={editConverti}
              onChange={(e) => setEditConverti(e.target.value as Converti)}
              className="w-full rounded-xl bg-raised px-3 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-emerald-400/50 appearance-none bg-[length:16px_16px] bg-[right_12px_center] bg-no-repeat"
              style={selectStyle}
            >
              {CONVERTI_OPTIONS.map((o) => (
                <option key={o.value || "x"} value={o.value} className="bg-card text-white">
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleSaveProfil}
            className={`${BTN} col-span-2 mt-1`}
          >
            {saved ? "Enregistré ✓" : "Enregistrer"}
          </button>
        </section>
      )}

      {tab === "objectifs" && (
        <section className="space-y-6">
          <h2 className="text-white/80 text-sm font-medium">Tes objectifs</h2>
          <div className="flex flex-wrap gap-2">
            {user.selectedSins.map((sin) => (
              <span
                key={sin}
                className="inline-flex rounded-full bg-raised px-3 py-1.5 text-sm text-white/90"
              >
                {getSinLabel(sin, user)}
              </span>
            ))}
          </div>

          <h2 className="text-white/80 text-sm font-medium pt-2">Niveau par objectif</h2>
          <ul className="space-y-3">
            {user.selectedSins.map((sin) => {
              const score = user.scores[sin] ?? 50;
              const label = getScoreLabel(score);
              return (
                <li key={sin} className="rounded-xl bg-card px-4 py-3">
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-white/90 text-sm font-medium">{getSinLabel(sin, user)}</span>
                    <span className="text-white/60 text-xs">{label}</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-violet-400/80 transition-all"
                      style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>

          <button
            type="button"
            onClick={() => router.push("/quiz?from=account")}
            className="w-full rounded-xl bg-white/10 py-3.5 text-white/90 font-medium hover:bg-white/15 transition-colors border border-white/10"
          >
            Modifier mes objectifs
          </button>
        </section>
      )}

      {tab === "plan" && (
        <section className="space-y-6">
          <h2 className="text-white/80 text-sm font-medium">Ton plan</h2>
          
          {/* Sélecteur du nombre d'actions par jour */}
          <div className="rounded-xl bg-card px-4 py-4 space-y-4">
            <div>
              <p className="text-white/90 text-sm font-medium mb-2">Nombre d&apos;actions par jour</p>
              <p className="text-white/60 text-xs mb-3">Avec le temps et les efforts, on s&apos;améliore. Tu peux augmenter progressivement le nombre d&apos;actions pour renforcer ta discipline.</p>
              <div className="flex gap-2">
                {([3, 5, 10] as const).map((count) => {
                  const isSelected = (user.profileInfo?.actionsPerDay ?? 3) === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => {
                        const updatedUser = {
                          ...user,
                          profileInfo: {
                            ...user.profileInfo,
                            actionsPerDay: count,
                          },
                        };
                        updatedUser.plan = generatePlan(updatedUser);
                        saveUser(updatedUser);
                        setUser(updatedUser);
                      }}
                      className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                        isSelected
                          ? "bg-moon text-ink border-2 border-moon"
                          : "bg-white/5 text-white/70 border-2 border-white/10 hover:bg-white/10"
                      }`}
                    >
                      {count}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          
          <div className="rounded-xl bg-emerald-500/10 px-4 py-4 space-y-3">
            <p className="text-emerald-200/90 text-sm font-medium">Chaque jour = {user.profileInfo?.actionsPerDay ?? 3} actions</p>
            <p className="text-white/80 text-sm">Tu valides ta journée en accomplissant les {user.profileInfo?.actionsPerDay ?? 3}. Si tu rechutes, tu perds la validation du jour.</p>
          </div>
          <div className="rounded-xl bg-card px-4 py-4 space-y-3">
            <p className="text-white/90 text-sm">Plan : 30 jours · Focus : {getSinLabel(user.plan.focusSin, user)}</p>
            {(user.selectedSins.includes("autre") && user.profileInfo?.customSinDescription) ? (
              <button
                type="button"
                onClick={async () => {
                  const updated = { ...user };
                  const customSin = updated.profileInfo?.customSinDescription?.trim();
                  if (customSin && needsAIActionsForCustomSin(customSin)) {
                    try {
                      const res = await fetch("/api/custom-sin-actions", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ customSin }),
                      });
                      const data = await res.json().catch(() => ({}));
                      if (data.action1?.length >= 5 && data.focus?.length >= 3) {
                        const cacheKey = customSin.toLowerCase();
                        updated.profileInfo = {
                          ...updated.profileInfo,
                          customSinActionsCache: {
                            ...updated.profileInfo?.customSinActionsCache,
                            [cacheKey]: { action1: data.action1, focus: data.focus },
                          },
                        };
                      }
                    } catch {
                      /* utilise les actions génériques en cas d'erreur */
                    }
                  }
                  updated.plan = generatePlan(updated);
                  saveUser(updated);
                  setUser(updated);
                }}
                className="text-emerald-300 hover:text-emerald-200 text-xs underline font-medium"
              >
                Régénérer le plan selon mon péché personnalisé ({user.profileInfo.customSinDescription})
              </button>
            ) : null}
            {!hasDefiStarted(user) ? (
              <p className="text-amber-200/90 text-sm">Défi pas encore commencé — va dans <button type="button" onClick={() => router.push("/parcours")} className="underline font-medium">Parcours</button> et clique sur &quot;Commencer&quot; quand tu es prêt.</p>
            ) : (
              <p className="text-white/80 text-sm">Jour actuel : {Math.min(dayNum, 30)}/30</p>
            )}
            {dayPlan && (() => {
              // Si pas d'intention ou ancienne intention fixe, utiliser ACTION_1 basé sur le numéro du jour
              let intentionTitle = dayPlan.intention?.title;
              if (!intentionTitle || intentionTitle === "Faire mon intention du jour" || intentionTitle.startsWith("Intention :")) {
                const focusSin: SelectedSin = user.plan.focusSin ?? "autre";
                const action1List = ACTION_1[focusSin] ?? ACTION_1.autre;
                const dayNum = dayPlan.day;
                const actionIdx = (dayNum - 1) % action1List.length;
                intentionTitle = action1List[actionIdx]?.title ?? "Faire mon intention du jour";
              }
              
              const actionsPerDay = user.profileInfo?.actionsPerDay ?? 3;
              const allActions = [
                    intentionTitle,
                    dayPlan.focus.title,
                    dayPlan.base.title,
                    ...(dayPlan.additionalActions?.map(a => a.title) ?? [])
                  ].slice(0, actionsPerDay);
              
              return (
                <div className="pt-2 space-y-2 border-t border-white/10">
                  <p className="text-white/60 text-xs font-medium">{actionsPerDay} actions du jour</p>
                  <ol className="space-y-1.5 text-sm font-medium list-decimal list-inside text-white/90">
                    {allActions.map((action, idx) => (
                      <li key={idx}>{action}</li>
                    ))}
                  </ol>
                </div>
              );
            })()}
          </div>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => router.push("/parcours")}
              className="w-full rounded-xl bg-white/10 py-3 text-white/90 font-medium hover:bg-white/15 transition-colors border border-white/10"
            >
              Voir tout le plan
            </button>
          </div>
        </section>
      )}
        </>
      )}

      {toast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 rounded-full bg-emerald-500/90 text-white text-sm font-medium px-4 py-2 shadow-lg">
          Copié
        </div>
      )}
    </div>
  );
}
