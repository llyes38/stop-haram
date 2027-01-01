"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useNav, useUrlStep } from "@/lib/nav";
import { BTN, BTN_SOFT, FIELD } from "@/components/ui";
import StopHaramLogo from "@/components/brand/StopHaramLogo";
import { useAuthStatus } from "@/components/auth/AuthProvider";
import { appEntry } from "@/lib/authState";
import { getPendingGift } from "@/lib/pending";
import TrialEntry from "@/components/TrialEntry";
import { isTrialEmail } from "@/lib/trial";
import { supabase } from "@/lib/supabase/client";

const GOOGLE_ENABLED = process.env.NEXT_PUBLIC_GOOGLE_LOGIN === "1";
const RESEND_AFTER = 60;
/** Longueur réglée dans Supabase : Authentication > Sign In / Providers > Email. */
const CODE_LENGTH = 8;

function readableError(error: { status?: number; code?: string; message: string }): string {
  if (error.status === 429) return "Trop d'essais. Attends une minute puis réessaie.";
  if (error.code === "otp_expired") return "Ce code est faux ou a expiré. Vérifie-le ou demandes-en un nouveau.";
  if (error.code === "email_address_invalid" || error.code === "validation_failed") return "Cette adresse email n'est pas valable.";
  if (error.status === 0 || /fetch/i.test(error.message)) return "Pas de connexion internet. Réessaie.";
  return "Ça n'a pas marché. Réessaie dans un instant.";
}

const SENT_TO = "stopharam_code_envoye_a";
const readSentTo = () => (typeof window === "undefined" ? "" : window.sessionStorage.getItem(SENT_TO) ?? "");

function LoginContent() {
  const nav = useNav();
  const params = useSearchParams();
  const { user, loading, access, accessError, notice, refreshAccess, signOut } = useAuthStatus();
  const [email, setEmail] = useState(() => params.get("email") ?? readSentTo());
  const [consent, setConsent] = useState(false);
  const { value: stepParam, open: openStep, close: closeStep } = useUrlStep("etape");
  const step = stepParam === "code" && email.trim() ? "code" : "email";
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);
  const paid = params.get("paiement") === "ok";
  const gift = typeof window !== "undefined" && !!getPendingGift();

  useEffect(() => {
    if (user && !loading && access.active) nav.enter(appEntry());
  }, [user, loading, access.active, nav]);

  // Déjà connecté(e) avec un cadeau en attente : on l'active.
  useEffect(() => {
    if (user && !loading && getPendingGift()) void refreshAccess();
  }, [user, loading, refreshAccess]);

  // Lien d'essai : ni email ni code. On demande au serveur de quel lien il s'agit.
  const [trial, setTrial] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    const pending = getPendingGift();
    if (!pending || paid) return setTrial(null);
    fetch("/api/gift/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: pending }),
    })
      .then((res) => res.json())
      .then((data) => setTrial(data?.valid && data.trial ? pending : null))
      .catch(() => setTrial(null));
  }, [paid]);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  useEffect(() => {
    if (step === "code") codeRef.current?.focus();
  }, [step]);

  const sendCode = async () => {
    setBusy(true);
    setError(null);
    const { error: e } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        data: { consent_at: new Date().toISOString() },
      },
    });
    setBusy(false);
    if (e) return setError(readableError(e));
    setCode("");
    // Android peut fermer l'onglet pendant qu'on lit l'email : on garde l'adresse pour pouvoir taper le code au retour.
    window.sessionStorage.setItem(SENT_TO, email.trim());
    openStep("code");
    setWait(RESEND_AFTER);
  };

  const verify = async (token: string) => {
    setBusy(true);
    setError(null);
    const { error: e } = await supabase.auth.verifyOtp({ email: email.trim(), token, type: "email" });
    setBusy(false);
    if (e) {
      setError(readableError(e));
      setCode("");
      codeRef.current?.focus();
    }
  };

  const withGoogle = async () => {
    setError(null);
    const { error: e } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (e) setError(readableError(e));
  };

  const button = BTN;
  const secondary = "w-full text-center text-sm text-white/70 min-h-11";

  let content: React.ReactNode;

  if (user && (loading || access.active)) {
    content = <p className="text-white/80 text-sm text-center">Connexion réussie. Chargement de ton espace…</p>;
  } else if (user) {
    content = (
      <div className="space-y-4">
        <h1 className="text-[26px] font-bold leading-[1.2]">{accessError ? "Petit souci de connexion" : "Tu es connecté(e)"}</h1>
        <p className="text-white/80 text-sm leading-relaxed">
          {accessError ? (
            "Ton compte est ouvert, mais on n'a pas pu vérifier ton abonnement. Réessaie dans un instant."
          ) : (
            <>
              {notice ? `${notice} ` : ""}
              Aucun abonnement en cours{isTrialEmail(user.email) ? "" : <> pour <strong>{user.email}</strong></>}.
              {paid && " Ton paiement peut mettre une minute à apparaître."}
            </>
          )}
        </p>
        {accessError || paid ? (
          <button type="button" className={button} onClick={() => void refreshAccess()}>
            Vérifier à nouveau
          </button>
        ) : (
          <Link href="/checkout" className={`${button} flex items-center justify-center`}>
            Voir les abonnements
          </Link>
        )}
        <button
          type="button"
          className={secondary}
          onClick={async () => {
            if (!(await signOut())) setError("Tes derniers changements ne sont pas encore sauvegardés. Réessaie avec internet.");
            else closeStep();
          }}
        >
          Utiliser une autre adresse email
        </button>
      </div>
    );
  } else if (trial === undefined) {
    content = <p className="text-white/80 text-sm text-center">Chargement…</p>;
  } else if (trial && step === "email") {
    content = <TrialEntry code={trial} onLogin={() => setTrial(null)} />;
  } else if (step === "code") {
    content = (
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (code.length === CODE_LENGTH) void verify(code);
        }}
      >
        <h1 className="text-[26px] font-bold leading-[1.2]">Entre ton code</h1>
        <p className="text-white/80 text-sm leading-relaxed">
          On vient d&apos;envoyer un code à <strong>{email.trim()}</strong>. Regarde aussi dans les spams.
        </p>
        <input
          ref={codeRef}
          value={code}
          onChange={(e) => {
            const next = e.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH);
            setCode(next);
            if (next.length === CODE_LENGTH && !busy) void verify(next);
          }}
          inputMode="numeric"
          autoComplete="one-time-code"
          aria-label="Code reçu par email"
          placeholder={"0".repeat(CODE_LENGTH)}
          className="w-full min-h-16 rounded-2xl bg-card px-4 text-center text-2xl tracking-[0.25em] text-white placeholder-white/30 ring-1 ring-white/10 focus:outline-none focus:ring-2 focus:ring-moon"
        />
        <button type="submit" disabled={busy || code.length < CODE_LENGTH} className={button}>
          {busy ? "Vérification…" : "Continuer"}
        </button>
        <button type="button" disabled={busy || wait > 0} onClick={() => void sendCode()} className={`${secondary} disabled:opacity-50`}>
          {wait > 0 ? `Renvoyer un code dans ${wait} s` : "Renvoyer un code"}
        </button>
        <button type="button" onClick={() => { closeStep(); setError(null); }} className={secondary}>
          Changer d&apos;adresse email
        </button>
      </form>
    );
  } else {
    content = (
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void sendCode();
        }}
      >
        <h1 className="text-[26px] font-bold leading-[1.2]">
          {paid ? "Paiement confirmé" : gift ? "Active ton cadeau" : "Ton compte"}
        </h1>
        <p className="text-white/80 text-sm leading-relaxed">
          {paid || gift
            ? "Dernière étape : ton adresse email. Elle te permet de retrouver ton accès et tes progrès, même si tu changes de téléphone."
            : "Entre ton adresse email. On t'envoie un code, il n'y a pas de mot de passe à retenir."}
        </p>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          aria-label="Adresse email"
          placeholder="ton@email.com"
          className={FIELD}
        />
        <label className="flex items-start gap-3 text-white/70 text-xs leading-relaxed">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-moon"
          />
          <span>
            J&apos;accepte les <Link href="/cgu" className="underline">conditions</Link> et j&apos;autorise StopHaram à
            enregistrer sur mon compte mes réponses et mes progrès, qui touchent à ma religion et à ma vie privée
            (<Link href="/confidentialite" className="underline">confidentialité</Link>).
          </span>
        </label>
        <button type="submit" disabled={busy || !consent || !email.trim()} className={button}>
          {busy ? "Envoi…" : "Recevoir mon code"}
        </button>
        {GOOGLE_ENABLED && (
          <button
            type="button"
            disabled={!consent}
            onClick={() => void withGoogle()}
            className={BTN_SOFT}
          >
            Continuer avec Google
          </button>
        )}
        {!paid && (
          <button type="button" onClick={() => nav.back("/start")} className={secondary}>
            Retour
          </button>
        )}
      </form>
    );
  }

  return (
    <main className="min-h-screen w-full sky text-white">
      <div className="mx-auto flex w-full max-w-[420px] flex-col px-6 pt-10 pb-12">
        <StopHaramLogo size={150} variant="dark" className="block mb-9" />
        {content}
        {error && <p role="alert" className="mt-4 text-amber-200 text-sm text-center">{error}</p>}
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginContent />
    </Suspense>
  );
}
