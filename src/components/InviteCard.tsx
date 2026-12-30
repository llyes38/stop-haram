"use client";

import { useEffect, useState } from "react";
import { BTN_SOFT } from "@/components/ui";
import { canShare, copyToClipboard, shareWithNative, APP_URL } from "@/lib/share";
import { inviteUrl, invitedBy, myFirstName } from "@/lib/invite";

/** Inviter un proche au défi à 2, ou répondre à la personne qui nous a invité. Jamais le score ni les réponses. */
export default function InviteCard({ reply }: { reply?: boolean }) {
  const [me, setMe] = useState("");
  const [from, setFrom] = useState<string | null>(null);
  const [native, setNative] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setMe(myFirstName());
    setFrom(invitedBy());
    setNative(canShare());
  }, []);

  const answering = !!reply && from !== null;
  const url = answering ? APP_URL : inviteUrl(me);
  const text = answering
    ? `Salam${from ? ` ${from}` : ""}, je relève le défi : 30 jours, chacun de notre côté. On prend des nouvelles l'un de l'autre chaque semaine ?`
    : "Salam, je commence un défi de 30 jours pour lâcher une mauvaise habitude. Tu le fais avec moi ? Chacun de son côté, et tes réponses restent privées.";

  const copy = async (value: string) => {
    if (!(await copyToClipboard(value))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <p className="mb-3 text-sm leading-relaxed text-white/80">
        {answering
          ? "Dis-lui que tu es dans le défi. Ton score et tes réponses ne sont pas dans le message."
          : "Ton ami reçoit une invitation, fait son propre quiz et te répond. Ton score et tes réponses ne sont jamais envoyés."}
      </p>
      <button
        type="button"
        className={BTN_SOFT}
        onClick={() => void (native ? shareWithNative({ title: "Défi à 2 sur StopHaram", text, url }) : copy(`${text}\n${url}`))}
      >
        {copied && !native ? "Message copié" : answering ? `Répondre${from ? ` à ${from}` : ""}` : native ? "Envoyer l'invitation" : "Copier l'invitation"}
      </button>
      {native && !answering && (
        <button type="button" onClick={() => void copy(url)} className="mt-1 min-h-11 w-full text-sm text-white/75">
          {copied ? "Lien copié" : "Copier le lien"}
        </button>
      )}
      <span role="status" className="sr-only">{copied ? "Copié" : ""}</span>
    </>
  );
}
