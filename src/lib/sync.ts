import { createClient } from "@/lib/supabase/client";
import {
  getPendingSwipes,
  markSwipeSynced,
  getPendingSwipeCount,
} from "@/lib/db/offline";
import { useAppStore } from "@/lib/store/app-store";

let syncInFlight = false;

export async function syncPendingSwipes() {
  if (syncInFlight) return;
  if (typeof window === "undefined" || !navigator.onLine) return;

  syncInFlight = true;
  try {
    const pending = await getPendingSwipes();
    if (pending.length === 0) {
      useAppStore.getState().setPendingSwipeCount(0);
      return;
    }

    const supabase = createClient();

    for (const swipe of pending) {
      const { error } = await supabase.from("swipes").upsert(
        {
          household_id: swipe.household_id,
          user_id: swipe.user_id,
          dish_id: swipe.dish_id,
          vote: swipe.vote,
          created_at: swipe.created_at,
        },
        { onConflict: "user_id,dish_id" }
      );

      if (!error) {
        await markSwipeSynced(swipe.localId);
      } else {
        console.error("Échec de synchro du swipe", swipe.localId, error);
      }
    }

    const remaining = await getPendingSwipeCount();
    useAppStore.getState().setPendingSwipeCount(remaining);
  } finally {
    syncInFlight = false;
  }
}
