"use client";

import { useState, useEffect } from "react";
import Etape, { Question } from "@/components/Etape";
import { BTN, FIELD } from "@/components/ui";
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
    <form onSubmit={handleSubmit}>
      <Etape
        id="profil"
        part={0.04}
        back="/start"
        footer={<button type="submit" disabled={!firstName.trim() || !age.trim()} className={BTN}>Continuer</button>}
      >
        <Question title="Un peu plus sur toi" />
        <div className="space-y-5">
          <div>
            <label htmlFor="firstName" className="mb-2 block text-sm font-medium text-white/90">Prénom</label>
            <input
              type="text"
              id="firstName"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              autoComplete="given-name"
              enterKeyHint="next"
              className={FIELD}
              placeholder="Ton prénom"
              required
            />
          </div>
          <div>
            <label htmlFor="age" className="mb-2 block text-sm font-medium text-white/90">Âge</label>
            <input
              type="number"
              id="age"
              inputMode="numeric"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              min="1"
              max="120"
              className={FIELD}
              placeholder="Ton âge"
              required
            />
          </div>
        </div>
      </Etape>
    </form>
  );
}
