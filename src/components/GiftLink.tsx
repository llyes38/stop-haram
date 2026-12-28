"use client";

import { useState } from "react";
import { copyToClipboard } from "@/lib/share";

/** Lien cadeau à envoyer à un proche. */
export default function GiftLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="w-full rounded-2xl bg-white/5 border border-emerald-500/30 p-5">
      <h2 className="text-emerald-200 font-semibold text-lg mb-2">Lien à partager</h2>
      <p className="text-white/80 text-sm mb-3">
        Envoie ce lien à ton proche : il active l&apos;offre sur son téléphone. Le lien ne marche qu&apos;une fois. Garde-le
        bien.
      </p>
      <p className="rounded-xl bg-white/10 border border-white/20 px-3 py-2 mb-4 break-all text-white/90 text-xs">{url}</p>
      <button
        type="button"
        onClick={async () => {
          if (await copyToClipboard(url)) {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }
        }}
        className="w-full rounded-xl bg-emerald-500/40 border border-emerald-400/50 py-3 text-emerald-100 font-semibold text-sm"
      >
        {copied ? "Copié ✅" : "Copier le lien"}
      </button>
    </div>
  );
}
