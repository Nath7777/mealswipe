"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useAppStore } from "@/lib/store/app-store";
import type { Household, Profile } from "@/lib/supabase/types";

export function useHouseholds() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const households = useAppStore((s) => s.households);
  const activeHousehold = useAppStore((s) => s.activeHousehold);
  const setHouseholds = useAppStore((s) => s.setHouseholds);
  const setActiveHousehold = useAppStore((s) => s.setActiveHousehold);
  const setProfile = useAppStore((s) => s.setProfile);

  const reload = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      setLoading(false);
      return;
    }
    setUserId(userData.user.id);

    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userData.user.id)
      .single();
    setProfile(profile as Profile | null);

    const { data: memberships } = await supabase
      .from("household_members")
      .select("household_id, households(*)")
      .eq("user_id", userData.user.id);

    const hs: Household[] = ((memberships ?? []) as { households: Household | null }[])
      .map((m) => m.households)
      .filter((h): h is Household => h !== null);

    setHouseholds(hs);

    if (hs.length === 0) {
      router.push("/onboarding");
    } else if (!activeHousehold || !hs.find((h) => h.id === activeHousehold.id)) {
      setActiveHousehold(hs[0]);
    }

    setLoading(false);
  }, [activeHousehold, router, setActiveHousehold, setHouseholds, setProfile]);

  // Chargement initial des foyers de l'utilisateur au montage du hook.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { households, activeHousehold, loading, userId, reload };
}
