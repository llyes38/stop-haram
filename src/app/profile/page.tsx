"use client";

import { useState, useEffect } from "react";
import BackButton from "@/components/BackButton";
import { useRouter } from "next/navigation";
import { ensureUserDefaults, saveUser, domainsToSins } from "@/lib/storage";
import { generatePlan } from "@/lib/programEngine";
import { setProfile, setState, updateLastRoute } from "@/lib/authState";
import { resetTemptationStats } from "@/lib/temptationStats";
import { todayKey } from "@/lib/date";
import { clearDefiDaysStatus } from "@/lib/defiDaysStatus";

export default function ProfilePage() {
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [age, setAge] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const raw = window.localStorage.getItem("stopharam_profile");
    if (raw) {
      try {
        const p = JSON.parse(raw) as { firstName?: string; age?: number };
        if (p.firstName) setFirstName(p.firstName);
        if (p.age != null) setAge(String(p.age));
      } catch {}
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof window === "undefined" || !firstName.trim() || !age.trim()) return;
    resetTemptationStats();
    clearDefiDaysStatus();
    const name = firstName.trim();
    const profile = {
      firstName: name,
      age: parseInt(age, 10),
    };
    window.localStorage.setItem("stopharam_profile", JSON.stringify(profile));
    setProfile({ name, ...profile });
    setState({ onboardingComplete: false, lastRoute: "/profile", startDate: todayKey(), dayCount: 0 });
    updateLastRoute("/profile");
    const domainLabelsRaw = window.localStorage.getItem("stopharam_domains");
    const domainLabels = domainLabelsRaw ? (JSON.parse(domainLabelsRaw) as string[]) : [];
    const selectedSins = domainsToSins(domainLabels);
    const scores: Record<string, number> = {};
    selectedSins.forEach((sin) => { scores[sin] = 50; });
    const user = ensureUserDefaults({
      name,
      selectedSins,
      scores,
      startDateISO: "",
      streakDays: 0,
    });
    if (!user.plan?.days?.length) {
      user.plan = generatePlan(user);
    }
    saveUser(user);
    window.localStorage.setItem("user_name", name);
    router.push("/quiz");
  };

  return (
    <main
      className="min-h-screen w-full flex flex-col px-6 pt-10 pb-8 relative overflow-hidden"
      style={{
        background:
          "var(--sky)",
      }}
    >

      <div className="w-full max-w-[420px] mx-auto flex flex-col flex-1 relative z-10">
        <div className="mb-6">
          <BackButton fallback="/start" />
        </div>
        <h1 className="text-white text-2xl sm:text-3xl font-bold text-left mb-8">
          Un peu plus sur toi
        </h1>

        <form onSubmit={handleSubmit} className="flex-1 flex flex-col">
          <div className="space-y-6 mb-8">
            <div>
              <label
                htmlFor="firstName"
                className="block text-white/90 text-sm font-medium mb-2"
              >
                Prénom
              </label>
              <input
                type="text"
                id="firstName"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-raised text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-violet-400/50 focus:border-white/10 transition-all"
                placeholder="Ton prénom"
                required
              />
            </div>

            <div>
              <label
                htmlFor="age"
                className="block text-white/90 text-sm font-medium mb-2"
              >
                Âge
              </label>
              <input
                type="number"
                id="age"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                min="1"
                max="120"
                className="w-full px-4 py-3 rounded-xl bg-raised text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-violet-400/50 focus:border-white/10 transition-all"
                placeholder="Ton âge"
                required
              />
            </div>

          </div>

          <button
            type="submit"
            disabled={!firstName.trim() || !age.trim()}
            className={`w-full py-3.5 rounded-xl font-semibold text-base transition-colors ${
              firstName.trim() && age.trim()
                ? "bg-moon text-ink hover:bg-amber-100 shadow-lg"
                : "bg-white/20 text-white/50 cursor-not-allowed"
            }`}
          >
            Continuer
          </button>
        </form>
      </div>
    </main>
  );
}
