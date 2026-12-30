"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Etape from "@/components/Etape";
import InviteCard from "@/components/InviteCard";
import StopHaramLogo from "@/components/brand/StopHaramLogo";
import { BTN, CARD } from "@/components/ui";
import { useAuthStatus } from "@/components/auth/AuthProvider";
import { hasLocalAccess } from "@/lib/access";
import { acceptInvite, nameFromHash } from "@/lib/invite";

/** Ce que voit l'ami en ouvrant le lien : qui l'invite, à quoi, et ce qui reste privé. */
export default function Invitation() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStatus();
  const [from, setFrom] = useState("");
  const [accepted, setAccepted] = useState(false);

  useEffect(() => setFrom(nameFromHash(window.location.hash)), []);

  const accept = () => {
    acceptInvite(from);
    // Déjà dans l'app : il ne reste qu'à répondre.
    if (isAuthenticated || hasLocalAccess()) setAccepted(true);
    else router.push("/profile");
  };

  const steps = [
    ["Tu fais ton quiz", "Quelques questions pour voir où tu en es. C'est gratuit."],
    ["Tu découvres ton plan", "30 jours, avec 3 actions simples par jour."],
    [`Tu réponds à ${from || "ton ami"}`, "Vous avancez chacun de votre côté, et vous vous soutenez."],
  ];

  return (
    <Etape
      id="invitation"
      footer={
        accepted ? (
          <button type="button" onClick={() => router.push("/home")} className={BTN}>Ouvrir mon app</button>
        ) : (
          <>
            <button type="button" onClick={accept} className={`${BTN} min-h-14 text-[17px]`}>Je relève le défi</button>
            <Link href="/start" className="mt-1 flex min-h-11 items-center justify-center text-sm text-white/80">C&apos;est quoi StopHaram ?</Link>
          </>
        )
      }
    >
      <StopHaramLogo size={132} variant="dark" className="self-start" />
      <h1 className="mt-7 text-balance text-[clamp(29px,8.6vw,36px)] font-bold leading-[1.12] tracking-[-0.03em]">
        {from || "Un proche"} te propose un défi à 2
      </h1>
      <p className="mt-3 text-pretty text-lg font-medium leading-snug text-moon">
        30 jours pour lâcher une mauvaise habitude, ensemble.
      </p>

      {accepted ? (
        <div className={`${CARD} mt-6 px-4 py-4`}>
          <InviteCard reply />
        </div>
      ) : (
        <>
          <ol className="mt-6 space-y-4">
            {steps.map(([title, text], i) => (
              <li key={title} className="flex gap-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-raised font-semibold text-moon" aria-hidden>{i + 1}</span>
                <span>
                  <span className="block text-[15px] font-semibold">{title}</span>
                  <span className="block text-sm leading-relaxed text-white/75">{text}</span>
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-5 rounded-3xl bg-emerald-500/15 px-4 py-3.5 text-sm leading-relaxed text-emerald-100">
            {from || "Ton ami"} ne verra ni ton score, ni tes réponses.
          </p>
          <p className="mt-3 text-xs leading-relaxed text-white/60">Après le quiz, le suivi complet dans l&apos;app est sur abonnement.</p>
        </>
      )}
    </Etape>
  );
}
