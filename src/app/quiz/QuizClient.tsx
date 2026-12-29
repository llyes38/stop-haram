"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useNav, useUrlStep } from "@/lib/nav";
import { clearQuizDraft, readQuizDraft, saveQuizDraft } from "@/lib/quizDraft";
import Etape, { Choix, Question } from "@/components/Etape";
import { BTN, CARD, FIELD } from "@/components/ui";
import { ensureUserDefaults, getUser, saveUser, domainsToSins } from "@/lib/storage";
import { generatePlan, needsAIActionsForCustomSin } from "@/lib/programEngine";
import { updateLastRoute, setProfile } from "@/lib/authState";
import type { SelectedSin } from "@/lib/storage";

const GENDER_QUESTION = {
  id: "gender",
  text: "Tu es :",
  options: ["Un homme", "Une femme"],
};

const DOMAINS = [
  "Prière / retard / négligence",
  "Regards / contenu explicite",
  "Relations illicites",
  "Alcool / drogues",
  "Mensonge / double vie",
  "Colère / insultes",
  "Musique / temps perdu",
  "Réseaux sociaux / addiction téléphone",
  "Désobéissance aux parents",
  "Autre / je ne sais pas encore",
];

// Fonction pour convertir les péchés en domaines
const SIN_TO_DOMAIN: Record<SelectedSin, string> = {
  priere: "Prière / retard / négligence",
  regard: "Regards / contenu explicite",
  porno: "Relations illicites",
  drogue: "Alcool / drogues",
  mensonge: "Mensonge / double vie",
  colere: "Colère / insultes",
  musique: "Musique / temps perdu",
  jeux: "Réseaux sociaux / addiction téléphone",
  alcool: "Alcool / drogues",
  parents: "Désobéissance aux parents",
  autre: "Autre / je ne sais pas encore",
};

function sinsToDomains(sins: SelectedSin[]): string[] {
  return sins.map((sin) => SIN_TO_DOMAIN[sin] || "").filter(Boolean);
}

const QUESTIONS = [
  { id: "q1", text: "À quelle fréquence tu retombes (tous domaines confondus) ?", options: ["Plusieurs fois par jour", "Une fois par jour", "Quelques fois par semaine", "Rarement"] },
  { id: "q2", text: "Quand est-ce que ça arrive le plus souvent ?", options: ["Le soir", "Après une journée stressante", "Quand je suis seul", "Par ennui", "Après les réseaux sociaux"] },
  { id: "q3", text: "Quel est le déclencheur principal ?", options: ["Stress / anxiété", "Solitude", "Ennui", "Habitude automatique", "Tentation extérieure (réseaux, amis, environnement)"] },
  { id: "q4", text: "Depuis combien de temps tu luttes avec ça ?", options: ["Moins de 6 mois", "6 à 12 mois", "1 à 3 ans", "Plus de 3 ans"] },
  { id: "q5", text: "Qu'est-ce qui t'empêche le plus d'arrêter ?", options: ["Manque de plan", "Je craque trop vite", "Je culpabilise puis je recommence", "Je suis entouré de tentations", "Je n'arrive pas à tenir quand je suis seul"] },
  { id: "q6", text: "Après être retombé, tu te sens plutôt…", options: ["Coupable", "Vide / triste", "En colère contre moi", "Indifférent", "Motivé à changer"] },
  { id: "q7", text: "Ton objectif principal avec StopHaram est de :", options: ["Arrêter complètement", "Réduire fortement", "Reprendre le contrôle", "Progresser spirituellement", "Mieux gérer mes émotions"] },
  { id: "q8", text: "Qu'est-ce que tu as déjà essayé pour arrêter ?", options: ["Rien de sérieux jusqu'à maintenant", "J'ai essayé seul, sans méthode", "J'ai tenu quelques jours / semaines", "J'ai déjà suivi des conseils ou un programme", "J'ai déjà rechuté plusieurs fois malgré mes efforts"] },
  { id: "q9", text: "Si rien ne change, comment vois-tu la situation dans 1 an ?", options: ["Ça ira mieux naturellement", "Ce sera pareil", "Ce sera probablement pire", "J'ai peur que ça prenne plus de place dans ma vie", "Je préfère ne pas y penser"] },
  { id: "q10", text: "Qu'est-ce qui t'aiderait vraiment à tenir sur la durée ?", options: ["Des rappels simples", "Un cadre clair et progressif", "Un suivi quotidien", "Un accompagnement discret et bienveillant", "Je ne sais pas encore"] },
];

export default function QuizClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nav = useNav();
  const from = searchParams.get("from");
  const fromAccount = from === "account";
  const fromParcours = from === "parcours";
  const fromCompanion = from === "companion";
  const isModify = fromAccount || fromParcours || fromCompanion;
  const exit = fromAccount ? "/account?tab=objectifs" : fromParcours ? "/parcours" : fromCompanion ? "/home" : "/profile";
  const { value: stepParam, open: openStep, close: closeStep } = useUrlStep("etape");
  /** Pour modifier : un seul écran, le choix des péchés. Le questionnaire complet ne sert qu'au premier passage. */
  const currentStep = isModify ? 1 : Math.min(11, Math.max(0, Number(stepParam) || 0));
  const [selectedDomains, setSelectedDomains] = useState<string[]>([]);
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [tempMultiSelect, setTempMultiSelect] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [age, setAge] = useState("");
  const [customSinDescription, setCustomSinDescription] = useState("");
  const [isUpdatingPlan, setIsUpdatingPlan] = useState(false);

  const saveToLocalStorage = () => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem("stopharam_quiz", JSON.stringify(answers));
    window.localStorage.setItem("stopharam_domains", JSON.stringify(selectedDomains));
  };

  // Reprend les réponses en cours (page rechargée, retour depuis l'analyse), sinon celles du compte à modifier.
  useEffect(() => {
    const draft = isModify ? null : readQuizDraft(from);
    const saved = isModify ? getUser() : null;
    if (draft) {
      setSelectedDomains(draft.domains);
      setAnswers(draft.answers);
      setCustomSinDescription(draft.customSin);
    } else if (saved) {
      setSelectedDomains(sinsToDomains(saved.selectedSins));
      setAnswers((saved.answers as Record<string, string | string[]> | undefined) ?? {});
      setCustomSinDescription(saved.profileInfo?.customSinDescription || "");
      setFirstName(saved.name || "");
      if (saved.profileInfo?.age) setAge(String(saved.profileInfo.age));
    }
    // Étape ouverte ou modification sans aucune réponse connue : on repart du début.
    if (!draft && !saved && (stepParam || isModify)) router.replace("/quiz");
    setLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from]);

  useEffect(() => {
    if (loaded && !isModify) saveQuizDraft(from, { domains: selectedDomains, answers, customSin: customSinDescription });
  }, [loaded, isModify, from, selectedDomains, answers, customSinDescription]);

  useEffect(() => {
    if (currentStep >= 2 && currentStep <= 11) {
      const q = QUESTIONS[currentStep - 2];
      if (q && answers[q.id]) {
        const prev = answers[q.id];
        setTempMultiSelect(Array.isArray(prev) ? [...prev] : []);
      } else {
        setTempMultiSelect([]);
      }
    } else {
      setTempMultiSelect([]);
    }
  }, [currentStep, answers]);

  const handleGenderAnswer = (option: string) => {
    // Un seul choix possible : le toucher suffit pour passer à la suite.
    const next = { ...answers, gender: option };
    setAnswers(next);
    window.localStorage.setItem("stopharam_quiz", JSON.stringify(next));
    openStep("1");
  };

  const handleContinueGender = () => {
    if (!answers.gender) return;
    saveToLocalStorage();
    openStep("1");
  };

  const handleDomainToggle = (domain: string) => {
    setSelectedDomains((prev) => {
      const next = prev.includes(domain) ? prev.filter((d) => d !== domain) : [...prev, domain];
      if (!next.includes("Autre / je ne sais pas encore")) {
        setCustomSinDescription("");
        if (!isModify) window.localStorage.removeItem("stopharam_custom_sin");
      }
      return next;
    });
  };

  const handleContinueFromDomains = () => {
    if (selectedDomains.length === 0) return;
    const hasAutre = selectedDomains.includes("Autre / je ne sais pas encore");
    if (hasAutre && !customSinDescription.trim()) return;
    if (typeof window !== "undefined" && hasAutre) {
      window.localStorage.setItem("stopharam_custom_sin", customSinDescription.trim());
    }
    if (isModify) {
      if (!hasAutre) window.localStorage.removeItem("stopharam_custom_sin");
      window.localStorage.setItem("stopharam_domains", JSON.stringify(selectedDomains));
      void handleFinishQuiz();
      return;
    }
    saveToLocalStorage();
    openStep("2");
  };

  const handleMultiSelectToggle = (option: string) => {
    const selected = Array.isArray(tempMultiSelect) ? tempMultiSelect : [];
    if (selected.includes(option)) {
      setTempMultiSelect(selected.filter((o) => o !== option));
    } else {
      setTempMultiSelect([...selected, option]);
    }
  };

  const handleContinueMultiSelect = () => {
    if (tempMultiSelect.length === 0) return;
    const question = QUESTIONS[currentStep - 2];
    if (!question) return;
    const newAnswers = { ...answers, [question.id]: [...tempMultiSelect] };
    setAnswers(newAnswers);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("stopharam_quiz", JSON.stringify(newAnswers));
      window.localStorage.setItem("stopharam_domains", JSON.stringify(selectedDomains));
    }
    if (currentStep < 11) {
      openStep(String(currentStep + 1));
    } else {
      handleFinishQuiz();
    }
  };

  const handleBack = () => {
    if (isModify) nav.returnTo(exit);
    else if (currentStep > 0) closeStep(currentStep > 1 ? String(currentStep - 1) : null);
    else nav.back(exit);
  };

  const handleFinishQuiz = async () => {
    setIsUpdatingPlan(true);
    try {
      let profile = { firstName: firstName.trim(), age: parseInt(age, 10) };
      if (typeof window !== "undefined") {
      const savedProfile = window.localStorage.getItem("stopharam_profile");
      if (savedProfile && (!profile.firstName || isNaN(profile.age))) {
        try {
          const p = JSON.parse(savedProfile) as { firstName?: string; age?: number };
          if (!profile.firstName && p.firstName) profile = { ...profile, firstName: p.firstName };
          if (isNaN(profile.age) && typeof p.age === "number") profile = { ...profile, age: p.age };
        } catch {}
      }
      if (!fromParcours && !fromCompanion) {
        window.localStorage.setItem("stopharam_profile", JSON.stringify(profile));
      }
      updateLastRoute("/quiz");
      const selectedSins = domainsToSins(selectedDomains);
      const scores: Record<string, number> = {};
      selectedSins.forEach((sin) => { scores[sin] = 50; });
      const hasAutre = selectedSins.includes("autre");
      const customSin = hasAutre && customSinDescription.trim() ? customSinDescription.trim() : undefined;
      const existingUser = getUser();
      
      let user;
      if (isModify && existingUser) {
        user = ensureUserDefaults({
          ...existingUser,
          name: (fromParcours || fromCompanion) ? existingUser.name : (profile.firstName || existingUser.name),
          selectedSins,
          // Un péché gardé garde son niveau, seul un nouveau part de 50.
          scores: { ...scores, ...existingUser.scores },
          answers: answers as Record<string, unknown>,
          profileInfo: {
            ...existingUser.profileInfo,
            customSinDescription: customSin,
          },
        });
      } else {
        user = ensureUserDefaults({
          name: profile.firstName || "Utilisateur",
          selectedSins,
          scores,
          answers: answers as Record<string, unknown>,
          startDateISO: "",
          streakDays: 0,
          profileInfo: {
            customSinDescription: customSin,
            age: Number.isNaN(profile.age) ? undefined : profile.age,
            genre: answers.gender === "Un homme" ? "homme" : answers.gender === "Une femme" ? "femme" : undefined,
          },
        });
      }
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
            user.profileInfo = {
              ...user.profileInfo,
              customSinActionsCache: {
                ...user.profileInfo?.customSinActionsCache,
                [cacheKey]: { action1: data.action1, focus: data.focus },
              },
            };
          }
        } catch {
          /* utilise les actions génériques "autre" en cas d'erreur */
        }
      }
      user.plan = generatePlan(user);
      saveUser(user);
      
      if (isModify) {
        if (fromAccount) setProfile({ name: user.name });
        clearQuizDraft();
        nav.returnTo(exit);
        return;
      }
      }
      router.push("/analysis");
    } finally {
      setIsUpdatingPlan(false);
    }
  };

  const hasAutre = selectedDomains.includes("Autre / je ne sais pas encore");
  const domainsReady = selectedDomains.length > 0 && (!hasAutre || !!customSinDescription.trim());
  const question = currentStep >= 2 ? QUESTIONS[currentStep - 2] : null;
  const footer = isModify ? (
    <>
      <button type="button" onClick={handleContinueFromDomains} disabled={!domainsReady} className={BTN}>Enregistrer</button>
      <button type="button" onClick={() => nav.returnTo(exit)} className="mt-1 min-h-11 w-full text-sm text-white/70">Annuler</button>
    </>
  ) : currentStep === 0 ? (
    <button type="button" onClick={handleContinueGender} disabled={!answers.gender} className={BTN}>Continuer</button>
  ) : currentStep === 1 ? (
    <button type="button" onClick={handleContinueFromDomains} disabled={!domainsReady} className={BTN}>Continuer</button>
  ) : (
    <button type="button" onClick={handleContinueMultiSelect} disabled={tempMultiSelect.length === 0} className={BTN}>Continuer</button>
  );

  return (
    <Etape id={String(currentStep)} part={isModify ? undefined : 0.08 + currentStep * 0.038} onBack={handleBack} footer={footer}>
      {isUpdatingPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080d18]/75 px-6" role="status">
          <div className={`${CARD} w-full max-w-[320px] px-6 py-8 text-center`}>
            <div className="mx-auto mb-4 h-11 w-11 animate-spin rounded-full border-[3px] border-white/15 border-t-moon" />
            <p className="mb-1 font-semibold">Ton plan est en cours de mise à jour…</p>
            <p className="text-sm text-white/70">Personnalisation selon tes péchés. Un instant.</p>
          </div>
        </div>
      )}

      {currentStep === 0 && (
        <>
          <Question title={GENDER_QUESTION.text} />
          <div className="space-y-2.5">
            {GENDER_QUESTION.options.map((opt) => (
              <Choix key={opt} single checked={answers.gender === opt} onChange={() => handleGenderAnswer(opt)}>{opt}</Choix>
            ))}
          </div>
        </>
      )}

      {currentStep === 1 && (
        <>
          <Question
            title={isModify ? "Sur quoi veux-tu travailler ?" : "Sur quoi veux-tu travailler en priorité ?"}
            note={isModify ? "Coche ou décoche, puis enregistre. Ton défi et tes jours sont gardés." : "Tu peux en choisir un ou plusieurs."}
          />
          <div className="space-y-2">
            {DOMAINS.map((d) => (
              <Choix key={d} compact checked={selectedDomains.includes(d)} onChange={() => handleDomainToggle(d)}>{d}</Choix>
            ))}
          </div>
          {hasAutre && (
            <div className="mt-4">
              <label htmlFor="custom-sin" className="mb-2 block text-sm font-medium text-white/90">Décris ton péché en quelques mots</label>
              <input
                id="custom-sin"
                type="text"
                value={customSinDescription}
                onChange={(e) => setCustomSinDescription(e.target.value)}
                placeholder="Ex. médisance, paresse, tricherie…"
                className={FIELD}
              />
              <p className="mt-1.5 text-xs text-white/60">Ton plan sera adapté selon ce que tu écris.</p>
            </div>
          )}
        </>
      )}

      {question && (
        <>
          <p className="mb-2 text-sm font-medium text-moon">Question {currentStep - 1} / {QUESTIONS.length}</p>
          <Question title={question.text} note="Plusieurs réponses possibles." />
          <div className="space-y-2.5">
            {question.options.map((opt) => (
              <Choix key={opt} checked={tempMultiSelect.includes(opt)} onChange={() => handleMultiSelectToggle(opt)}>{opt}</Choix>
            ))}
          </div>
        </>
      )}
    </Etape>
  );
}
