"use client";

import { useEffect } from "react";
import { useAppStore } from "@/lib/store/app-store";
import { syncPendingSwipes } from "@/lib/sync";

export function ConnectivityProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const setOnline = useAppStore((s) => s.setOnline);

  useEffect(() => {
    setOnline(navigator.onLine);

    const handleOnline = () => {
      setOnline(true);
      syncPendingSwipes();
    };
    const handleOffline = () => setOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Tentative de synchro au chargement, au cas où des votes
    // soient restés en attente d'une session précédente.
    if (navigator.onLine) {
      syncPendingSwipes();
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [setOnline]);

  return <>{children}</>;
}
