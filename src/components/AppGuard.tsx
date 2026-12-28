"use client";

import { Fragment, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStatus } from "@/components/auth/AuthProvider";
import { appEntry, hasQuizData, isFreeRoute, isParcoursRoute, isStartRoute } from "@/lib/authState";
import InstallPrompt from "./InstallPrompt";

/** Où envoyer la personne, ou null si elle peut rester sur cette page. */
function redirectFor(pathname: string, hasAccess: boolean, isSignedIn: boolean): string | null {
  if (isFreeRoute(pathname)) return null;
  if (isStartRoute(pathname)) {
    if (hasAccess) return appEntry();
    return pathname === "/" ? "/start" : null;
  }
  // Refaire le premier questionnaire effacerait le suivi d'une personne abonnée.
  if (pathname === "/profile" && hasAccess && hasQuizData()) return "/home";
  if (isParcoursRoute(pathname)) return null;
  if (!hasAccess) return isSignedIn ? "/offer" : "/start";
  if (!hasQuizData()) return "/profile";
  return null;
}

export default function AppGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname() ?? "/";
  const { user, loading, accessError, isAuthenticated, dataVersion, refreshAccess } = useAuthStatus();

  const isFree = isFreeRoute(pathname);
  const target = loading ? null : redirectFor(pathname, isAuthenticated, !!user);
  const needsAccess = !isFree && !isStartRoute(pathname) && !isParcoursRoute(pathname);
  // Panne réseau : on ne renvoie pas une personne abonnée vers la page de paiement.
  const blocked = !loading && accessError && needsAccess;

  useEffect(() => {
    // Un lien cadeau ouvre toujours la page de départ, même pour une personne déjà abonnée.
    if (!target || blocked || (pathname === "/start" && window.location.search.includes("offer="))) return;
    router.replace(target);
  }, [target, blocked, pathname, router]);

  if (blocked) {
    return (
      <Screen>
        <p className="text-white/90 text-sm mb-4 text-center">
          Impossible de vérifier ton abonnement. Vérifie ta connexion internet.
        </p>
        <button
          type="button"
          onClick={() => void refreshAccess()}
          className="rounded-xl bg-white px-6 py-3 text-gray-900 font-semibold text-sm"
        >
          Réessayer
        </button>
      </Screen>
    );
  }

  if (!isFree && (loading || (target && pathname !== "/start"))) {
    return (
      <Screen>
        <p className="text-white/70 text-sm">Chargement…</p>
      </Screen>
    );
  }

  return (
    <Fragment key={dataVersion}>
      {children}
      {!isFree && pathname !== "/urgence" && <InstallPrompt />}
    </Fragment>
  );
}

function Screen({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 bg-gradient-to-b from-[#0a1f12] via-[#0d2818] to-[#0a1c2e]">
      {children}
    </div>
  );
}
