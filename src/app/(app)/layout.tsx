"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";
import FlyingPoint from "@/components/FlyingPoint";
import Image from "next/image";
import PointsBadge from "@/components/PointsBadge";
import PrayerTimeReminder from "@/components/PrayerTimeReminder";
import { useAuthStatus } from "@/components/auth/AuthProvider";
import { hasDecouverteSeen } from "@/lib/decouverteStorage";
import { publishProgress } from "@/lib/challengeProgress";
import { useDayVersion } from "@/lib/counters";
import { refreshStreak } from "@/lib/rechuteCheck";

const MAIN_TABS = ["/home", "/parcours", "/community", "/account"];

/** Pages réservées aux personnes qui ont accès à l'app (vérifié par AppGuard). */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { access } = useAuthStatus();
  const [ready, setReady] = useState(false);
  const dayVersion = useDayVersion();
  const badgeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    refreshStreak();
    if (!hasDecouverteSeen()) {
      router.replace("/decouverte");
      return;
    }
    setReady(true);
    void publishProgress();
  }, [router, pathname, dayVersion]);

  if (!ready) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-b from-[#0a1f12] via-[#0d2818] to-[#0a1c2e]">
        <p className="text-white/70 text-sm">Chargement…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex flex-col bg-gradient-to-b from-[#0a1f12] via-[#0d2818] to-[#0a1c2e]">
      <PrayerTimeReminder />
      <FlyingPoint targetRef={badgeRef} />
      <main className="flex-1 min-h-0 w-full max-w-[420px] mx-auto pb-20 overflow-y-auto overflow-x-hidden">
        {access.paymentIssue && (
          <button
            type="button"
            onClick={() => router.push("/account")}
            className="mx-4 mt-3 rounded-xl bg-amber-500/15 border border-amber-400/30 px-4 py-3 text-left text-amber-200 text-sm"
          >
            Ton dernier paiement n&apos;est pas passé. Mets à jour ta carte dans Compte pour garder ton accès.
          </button>
        )}
        {MAIN_TABS.includes(pathname) && (
          <div className="flex items-center justify-between px-4 py-2.5">
            <Image src="/brand/stopharam-logo-bar.png" alt="StopHaram" width={108} height={34} priority />
            <div ref={badgeRef}>
              <PointsBadge />
            </div>
          </div>
        )}
        <Fragment key={dayVersion}>{children}</Fragment>
      </main>
      <BottomNav />
    </div>
  );
}
