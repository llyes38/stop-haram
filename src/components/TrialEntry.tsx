"use client";

import { useState } from "react";
import Link from "next/link";
import Icon from "@/components/Icon";
import { BTN, CARD } from "@/components/ui";
import { appEntry } from "@/lib/authState";
import { clearPending } from "@/lib/pending";

/** À la place du paiement pour un lien d'essai : gratuit, sans email ni code. */
export default function TrialEntry({ code, onLogin }: { code: string; onLogin: () => void }) {
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const enter = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/gift/trial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, consent }),
      });
      if (res.ok) {
        clearPending();
        // Rechargement complet : la connexion vient d'être posée par le serveur.
        window.location.replace(appEntry());
        return;
      }
      setError((await res.json().catch(() => null))?.error ?? "Ça n'a pas marché. Réessaie dans un instant.");
    } catch {
      setError("Pas de connexion internet. Réessaie.");
    }
    setBusy(false);
  };

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        void enter();
      }}
    >
      <h1 className="text-[26px] font-bold leading-[1.2]">C&apos;est gratuit pour toi</h1>
      <section className={`${CARD} px-5 py-5`}>
        <p className="text-5xl font-bold text-moon">0 €</p>
        <p className="mt-1 text-sm text-white/75">Un mois d&apos;essai offert, sans suite payante.</p>
        <ul className="mt-4 space-y-2.5 text-[15px]">
          {["Pas de carte bancaire", "Pas d'email à donner", "Pas de code à recevoir"].map((text) => (
            <li key={text} className="flex items-center gap-3">
              <Icon e="✅" weight="fill" className="h-5 w-5 text-emerald-400" />
              {text}
            </li>
          ))}
        </ul>
      </section>
      <label className="flex items-start gap-3 text-xs leading-relaxed text-white/70">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 accent-moon"
        />
        <span>
          J&apos;accepte les <Link href="/cgu" className="underline">conditions</Link> et j&apos;autorise StopHaram à
          enregistrer mes réponses et mes progrès, qui touchent à ma religion et à ma vie privée
          (<Link href="/confidentialite" className="underline">confidentialité</Link>).
        </span>
      </label>
      <button type="submit" disabled={busy || !consent} className={BTN}>
        {busy ? "Ouverture…" : "Entrer dans l'app"}
      </button>
      {error && <p role="alert" className="text-center text-sm text-amber-200">{error}</p>}
      <p className="text-center text-xs leading-relaxed text-white/65">
        Ton accès reste sur ce téléphone. Ne te déconnecte pas pendant l&apos;essai.
      </p>
      <button type="button" onClick={onLogin} className="min-h-11 w-full text-center text-sm text-white/70">
        J&apos;ai déjà un compte
      </button>
    </form>
  );
}
