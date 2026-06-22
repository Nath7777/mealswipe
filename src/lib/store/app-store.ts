import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Household, Profile } from "@/lib/supabase/types";

interface AppState {
  activeHousehold: Household | null;
  households: Household[];
  profile: Profile | null;
  pendingSwipeCount: number;
  isOnline: boolean;
  setActiveHousehold: (h: Household | null) => void;
  setHouseholds: (hs: Household[]) => void;
  setProfile: (p: Profile | null) => void;
  setPendingSwipeCount: (n: number) => void;
  setOnline: (online: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      activeHousehold: null,
      households: [],
      profile: null,
      pendingSwipeCount: 0,
      isOnline: true,
      setActiveHousehold: (h) => set({ activeHousehold: h }),
      setHouseholds: (hs) => set({ households: hs }),
      setProfile: (p) => set({ profile: p }),
      setPendingSwipeCount: (n) => set({ pendingSwipeCount: n }),
      setOnline: (online) => set({ isOnline: online }),
    }),
    {
      name: "mealswipe-app-store",
      partialize: (state) => ({
        activeHousehold: state.activeHousehold,
      }),
    }
  )
);
