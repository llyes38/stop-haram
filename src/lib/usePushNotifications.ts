"use client";

import { useCallback, useEffect, useState } from "react";
import { hasSubscription, linkDevice, needsHomeScreen, pushSupported } from "@/lib/pushClient";

export type PushStatus = "loading" | "install" | "unsupported" | "prompt" | "subscribed" | "denied" | "error";

export function usePushNotifications() {
  const [status, setStatus] = useState<PushStatus>("loading");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (needsHomeScreen()) return setStatus("install");
    if (!pushSupported()) return setStatus("unsupported");
    if (Notification.permission === "denied") return setStatus("denied");
    hasSubscription().then(
      (ok) => setStatus(ok ? "subscribed" : "prompt"),
      () => setStatus("prompt")
    );
  }, []);

  /** Demande l'autorisation puis enregistre l'appareil. Renvoie true si c'est réussi. */
  const enable = useCallback(async (): Promise<boolean> => {
    setError(null);
    if (needsHomeScreen()) {
      setStatus("install");
      return false;
    }
    if (!pushSupported()) {
      setStatus("unsupported");
      return false;
    }
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      setStatus(permission === "denied" ? "denied" : "prompt");
      return false;
    }
    try {
      await linkDevice();
      setStatus("subscribed");
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur inconnue");
      setStatus("error");
      return false;
    }
  }, []);

  return { status, error, enable };
}
