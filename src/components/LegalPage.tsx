import Link from "next/link";
import BackButton from "@/components/BackButton";
import { LEGAL_UPDATED } from "@/lib/legal";

export default function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-gradient-to-b from-[#0a1f12] via-[#0d2818] to-[#0a1c2e] text-white">
      <div className="mx-auto w-full max-w-[640px] px-6 pt-10 pb-16">
        <BackButton fallback="/start" />
        <h1 className="mt-6 text-2xl font-bold">{title}</h1>
        <p className="mt-1 text-xs text-white/60">Mis à jour le {LEGAL_UPDATED}</p>
        <div className="mt-6 space-y-3 text-sm leading-relaxed text-white/85 [&_h2]:pt-5 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-white [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5 [&_a]:underline">
          {children}
        </div>
        <nav className="mt-10 flex flex-wrap gap-4 border-t border-white/10 pt-4 text-xs text-white/70">
          <Link href="/cgu" className="py-2 underline">Conditions</Link>
          <Link href="/confidentialite" className="py-2 underline">Confidentialité</Link>
          <Link href="/mentions-legales" className="py-2 underline">Mentions légales</Link>
        </nav>
      </div>
    </main>
  );
}
