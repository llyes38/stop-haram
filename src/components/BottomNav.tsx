"use client";

import Link from "next/link";
import { ChatCircleDots, House, Path, UserCircle, UsersThree } from "@phosphor-icons/react";
import { usePathname, useRouter } from "next/navigation";
import { useNav, useUrlStep } from "@/lib/nav";
import { useCompanionChat } from "@/hooks/useCompanionChat";
import CompanionChatDrawer from "@/components/companion/CompanionChatDrawer";
import { useAuthStatus } from "@/components/auth/AuthProvider";

const TABS = [
  { href: "/home", label: "Accueil", icon: "home" },
  { href: "/parcours", label: "Parcours", icon: "play" },
  { companion: true as const },
  { href: "/community", label: "Communauté", icon: "community" },
  { href: "/account", label: "Compte", icon: "user" },
] as const;

const ICONS = { home: House, play: Path, community: UsersThree, user: UserCircle };

export default function BottomNav() {
  const pathname = usePathname();
  const { isGuest } = useAuthStatus();
  const router = useRouter();
  const nav = useNav();
  const companion = useUrlStep("confier");

  /** Comme une app Android : depuis un onglet, le bouton retour ramène à l'accueil, puis quitte l'app. */
  const goTo = (e: React.MouseEvent, href: string) => {
    e.preventDefault();
    if (pathname === href && !window.location.search) return window.scrollTo({ top: 0, behavior: "smooth" });
    if (href === "/home" || pathname === href) return nav.returnTo(href);
    if (pathname === "/home") router.push(href);
    else router.replace(href);
  };
  const { messages, loading, error, sendMessage, clearError } = useCompanionChat();

  return (
    <>
      <nav className="safe-area-pb fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[420px] bg-night" aria-label="Navigation principale">
        <div className="flex h-16 items-stretch px-1">
          {TABS.map((tab) => {
            if ("companion" in tab) {
              return (
                <button
                  key="companion"
                  aria-label="Se confier"
                  type="button"
                  onClick={() => companion.open("1")}
                  className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1 text-moon active:opacity-70 transition"
                  title="Confie-toi sur ta journée, tes péchés ou tentations. On pourra améliorer ton plan personnalisé."
                >
                  <span className="flex h-8 w-14 items-center justify-center rounded-full bg-raised"><ChatCircleDots className="h-6 w-6" weight="duotone" aria-hidden /></span>
                  <span className="text-[11px] font-medium leading-none max-[345px]:text-[10px]">Se confier</span>
                </button>
              );
            }
            const { href, label } = tab;
            const active = pathname === href;
            const TabIcon = ICONS[tab.icon];
            return (
              <Link
                key={href}
                href={href}
                onClick={(e) => goTo(e, href)}
                className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 transition-colors ${active ? "text-white" : "text-white/60"}`}
                aria-current={active ? "page" : undefined}
              >
                <span className="relative flex h-8 items-center">
                  <TabIcon className="h-[26px] w-[26px]" weight={active ? "fill" : "regular"} aria-hidden />
                  {href === "/community" && <span className="absolute -right-5 top-0 rounded-full bg-raised px-1 text-[9px] font-medium leading-[14px] text-white/80" title="En construction">bêta</span>}
                </span>
                <span className="text-[11px] font-medium leading-none max-[345px]:text-[10px]">{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    <CompanionChatDrawer
      open={companion.value === "1"}
      onClose={() => companion.close()}
      messages={messages}
      loading={loading}
      error={error}
      onSend={sendMessage}
      onClearError={clearError}
    />
    </>
  );
}
