"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { useHouseholds } from "@/lib/hooks/use-households";
import { createClient } from "@/lib/supabase/client";
import { useAppStore } from "@/lib/store/app-store";
import { Button } from "@/components/ui/button";
import {
  Copy,
  Check,
  LogOut,
  Users,
  Bell,
  BellOff,
  Plus,
  Refrigerator,
} from "lucide-react";
import Link from "next/link";
import type { Profile } from "@/lib/supabase/types";
import { useNotificationPrompt } from "@/lib/hooks/use-notifications";

export default function SettingsPage() {
  const router = useRouter();
  const { activeHousehold, households, loading: householdsLoading } = useHouseholds();
  const profile = useAppStore((s) => s.profile);
  const [members, setMembers] = useState<Profile[]>([]);
  const [copied, setCopied] = useState(false);
  const { permission, requestPermission, supported } = useNotificationPrompt();

  const loadMembers = useCallback(async () => {
    if (!activeHousehold) return;
    const supabase = createClient();
    const { data } = await supabase
      .from("household_members")
      .select("profiles(*)")
      .eq("household_id", activeHousehold.id);
    setMembers(
      ((data ?? []) as { profiles: Profile | null }[])
        .map((m) => m.profiles)
        .filter((p): p is Profile => p !== null)
    );
  }, [activeHousehold]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadMembers();
  }, [loadMembers]);

  async function handleCopyCode() {
    if (!activeHousehold) return;
    await navigator.clipboard.writeText(activeHousehold.invite_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  if (householdsLoading) return null;

  return (
    <AppShell>
      <div className="flex flex-1 flex-col gap-6 p-4">
        <div>
          <h1 className="font-display text-xl font-semibold text-cream">
            Réglages
          </h1>
          {profile && (
            <p className="text-sm text-base-400">
              Connecté en tant que {profile.display_name}
            </p>
          )}
        </div>

        {/* Foyer actif */}
        {activeHousehold && (
          <section className="rounded-2xl border border-base-800 bg-base-900 p-4">
            <h2 className="mb-3 flex items-center gap-2 font-medium text-cream">
              <Users className="h-4 w-4 text-saffron" />
              {activeHousehold.name}
            </h2>

            <div className="mb-3 flex flex-col gap-1.5">
              {members.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center gap-2 text-sm text-base-200"
                >
                  <span>{m.avatar_emoji}</span>
                  {m.display_name}
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between rounded-xl bg-base-950 p-3">
              <div>
                <p className="font-data text-[10px] uppercase tracking-wider text-base-500">
                  Code d&apos;invitation
                </p>
                <p className="font-data text-sm text-cream">
                  {activeHousehold.invite_code}
                </p>
              </div>
              <button
                onClick={handleCopyCode}
                className="rounded-lg bg-base-800 p-2 text-base-300 hover:text-saffron"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-sauge" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
            </div>
            <p className="mt-2 text-xs text-base-500">
              Partage ce code à un membre de la famille pour qu&apos;il
              rejoigne ce foyer.
            </p>
          </section>
        )}

        {/* Tous les foyers */}
        <section>
          <p className="mb-2 font-data text-xs uppercase tracking-wider text-base-400">
            Mes foyers
          </p>
          <div className="flex flex-col gap-2">
            {households.map((h) => (
              <div
                key={h.id}
                className={`flex items-center justify-between rounded-xl border p-3 text-sm ${
                  h.id === activeHousehold?.id
                    ? "border-saffron bg-saffron-dim text-saffron"
                    : "border-base-800 text-base-200"
                }`}
              >
                {h.name}
              </div>
            ))}
          </div>
          <Link href="/onboarding">
            <Button variant="secondary" size="sm" className="mt-3 w-full">
              <Plus className="h-4 w-4" /> Créer ou rejoindre un foyer
            </Button>
          </Link>
        </section>

        {/* Mode frigo shortcut */}
        <Link href="/fridge">
          <button className="flex w-full items-center gap-3 rounded-2xl border border-base-800 bg-base-900 p-4 text-left hover:border-sauge">
            <Refrigerator className="h-5 w-5 text-sauge" />
            <div>
              <p className="font-medium text-cream">Mode frigo</p>
              <p className="text-xs text-base-400">
                Gérer les ingrédients disponibles
              </p>
            </div>
          </button>
        </Link>

        {/* Notifications */}
        {supported && (
          <section className="rounded-2xl border border-base-800 bg-base-900 p-4">
            <div className="flex items-center gap-3">
              {permission === "granted" ? (
                <Bell className="h-5 w-5 text-saffron" />
              ) : (
                <BellOff className="h-5 w-5 text-base-400" />
              )}
              <div className="flex-1">
                <p className="font-medium text-cream">Notifications</p>
                <p className="text-xs text-base-400">
                  {permission === "granted"
                    ? "Activées — rappels de swipe et menu prêt"
                    : "Reçois un rappel s'il te reste des plats à swiper"}
                </p>
              </div>
              {permission !== "granted" && (
                <Button size="sm" variant="secondary" onClick={requestPermission}>
                  Activer
                </Button>
              )}
            </div>
          </section>
        )}

        <Button variant="ghost" onClick={handleLogout} className="mt-auto">
          <LogOut className="h-4 w-4" /> Se déconnecter
        </Button>
      </div>
    </AppShell>
  );
}
