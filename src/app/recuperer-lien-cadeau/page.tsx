"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import GiftLink from "@/components/GiftLink";
import StopHaramLogo from "@/components/brand/StopHaramLogo";

export default function RecupererLienCadeauPage() {
  const router = useRouter();
  const [input, setInput] = useState("");
  const [giftUrl, setGiftUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const sessionId = input.match(/cs_[A-Za-z0-9_]+/)?.[0];
    if (!sessionId) {
      setError("Colle l'adresse complète de la page de confirmation, celle affichée après le paiement.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/checkout/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
      const data = await res.json();
      if (data.type === "gift") setGiftUrl(data.url);
      else setError(data.error ?? "Ce paiement n'est pas un cadeau, ou il n'est pas encore confirmé.");
    } catch {
      setError("Pas de connexion internet. Réessaie.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-b from-[#0a1f12] to-[#0a1c2e] text-white">
      <div className="mx-auto flex min-h-screen w-full max-w-[420px] flex-col items-center justify-center px-6 py-12">
        <StopHaramLogo size={100} variant="dark" className="block mb-6" />
        <h1 className="text-xl font-bold mb-4">Récupérer le lien cadeau</h1>
        {giftUrl ? (
          <GiftLink url={giftUrl} />
        ) : (
          <>
            <p className="text-white/70 text-sm text-center mb-6">
              Tu as payé pour offrir à un proche mais tu n&apos;as plus le lien ? Colle ici l&apos;adresse de la page de
              confirmation (après le paiement). Tu peux aussi nous écrire à{" "}
              <a href="mailto:contact.stopharam@gmail.com" className="underline">contact.stopharam@gmail.com</a>.
            </p>
            <form onSubmit={handleSubmit} className="w-full space-y-3">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                aria-label="Adresse de la page de confirmation"
                placeholder="https://stop-haram.com/success?session_id=cs_..."
                className="w-full rounded-xl bg-white/10 border border-white/20 px-4 py-3 text-white placeholder-white/40 text-sm"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-emerald-500/40 border border-emerald-400/50 py-3 text-emerald-100 font-semibold text-sm hover:bg-emerald-500/50 disabled:opacity-70"
              >
                {loading ? "Recherche…" : "Récupérer le lien"}
              </button>
            </form>
          </>
        )}
        {error && <p role="alert" className="text-amber-200 text-sm text-center mt-3">{error}</p>}
        <button type="button" onClick={() => router.back()} className="mt-6 text-white/60 text-sm hover:text-white/80 underline">
          Retour
        </button>
      </div>
    </main>
  );
}
