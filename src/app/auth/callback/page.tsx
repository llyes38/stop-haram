"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStatus } from "@/components/auth/AuthProvider";

/** Retour de Google ou du lien reçu par email. Supabase ouvre la session tout seul. */
export default function AuthCallbackPage() {
  const router = useRouter();
  const { user, loading } = useAuthStatus();
  const [late, setLate] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setLate(true), 4000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if ((user && !loading) || (late && !user)) router.replace("/login");
  }, [user, loading, late, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-[#0a1f12] via-[#0d2818] to-[#0a1c2e]">
      <p className="text-white/70 text-sm">Connexion…</p>
    </div>
  );
}
