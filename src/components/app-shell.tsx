"use client";

import { HouseholdSwitcher } from "@/components/household-switcher";
import { BottomNav } from "@/components/bottom-nav";
import { useAppStore } from "@/lib/store/app-store";
import { WifiOff, RefreshCw } from "lucide-react";

export function AppShell({ children }: { children: React.ReactNode }) {
  const isOnline = useAppStore((s) => s.isOnline);
  const pendingCount = useAppStore((s) => s.pendingSwipeCount);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-base-800 bg-base-950/95 px-4 py-3 backdrop-blur-sm pt-[max(0.75rem,env(safe-area-inset-top))]">
        <HouseholdSwitcher />
        {!isOnline && (
          <div className="flex items-center gap-1.5 rounded-full bg-base-800 px-2.5 py-1 text-xs text-base-400">
            <WifiOff className="h-3 w-3" />
            Hors ligne
          </div>
        )}
        {isOnline && pendingCount > 0 && (
          <div className="flex items-center gap-1.5 rounded-full bg-saffron-dim px-2.5 py-1 text-xs text-saffron">
            <RefreshCw className="h-3 w-3 animate-spin" />
            Synchro {pendingCount}
          </div>
        )}
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
      <BottomNav />
    </div>
  );
}
