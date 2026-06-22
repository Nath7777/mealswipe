import { openDB, type IDBPDatabase, type DBSchema } from "idb";
import type { Dish, FridgeItem } from "@/lib/supabase/types";

const DB_NAME = "mealswipe-db";
const DB_VERSION = 1;

export interface QueuedSwipe {
  localId: string;
  household_id: string;
  user_id: string;
  dish_id: string;
  vote: "yes" | "no" | "maybe";
  created_at: string;
  synced: boolean;
}

interface MealSwipeDB extends DBSchema {
  dishes: {
    key: string;
    value: Dish;
  };
  fridge: {
    key: string;
    value: FridgeItem;
  };
  swipeQueue: {
    key: string;
    value: QueuedSwipe;
    indexes: { synced: string };
  };
}

let dbPromise: Promise<IDBPDatabase<MealSwipeDB>> | null = null;

export function getDB() {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("IndexedDB indisponible côté serveur"));
  }
  if (!dbPromise) {
    dbPromise = openDB<MealSwipeDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("dishes")) {
          db.createObjectStore("dishes", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("fridge")) {
          db.createObjectStore("fridge", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("swipeQueue")) {
          const store = db.createObjectStore("swipeQueue", {
            keyPath: "localId",
          });
          store.createIndex("synced", "synced");
        }
      },
    });
  }
  return dbPromise;
}

// ---- Dishes cache (pour swiper hors ligne) ----
export async function cacheDishes(dishes: Dish[]) {
  const db = await getDB();
  const tx = db.transaction("dishes", "readwrite");
  await Promise.all(dishes.map((d) => tx.store.put(d)));
  await tx.done;
}

export async function getCachedDishes(householdId: string): Promise<Dish[]> {
  const db = await getDB();
  const all = await db.getAll("dishes");
  return all.filter((d) => d.household_id === householdId);
}

// ---- Swipe queue (votes en attente de synchro) ----
export async function queueSwipe(swipe: Omit<QueuedSwipe, "localId" | "synced">) {
  const db = await getDB();
  const localId = `${swipe.dish_id}-${swipe.user_id}-${Date.now()}`;
  await db.put("swipeQueue", { ...swipe, localId, synced: false });
  return localId;
}

export async function getPendingSwipes(): Promise<QueuedSwipe[]> {
  const db = await getDB();
  const all = await db.getAll("swipeQueue");
  return all.filter((s) => !s.synced);
}

export async function markSwipeSynced(localId: string) {
  const db = await getDB();
  await db.delete("swipeQueue", localId);
}

export async function getPendingSwipeCount(): Promise<number> {
  const pending = await getPendingSwipes();
  return pending.length;
}

// ---- Fridge cache ----
export async function cacheFridgeItems(items: FridgeItem[], householdId: string) {
  const db = await getDB();
  const tx = db.transaction("fridge", "readwrite");
  const existing = await tx.store.getAll();
  await Promise.all(
    existing
      .filter((i) => i.household_id === householdId)
      .map((i) => tx.store.delete(i.id))
  );
  await Promise.all(items.map((i) => tx.store.put(i)));
  await tx.done;
}

export async function getCachedFridgeItems(
  householdId: string
): Promise<FridgeItem[]> {
  const db = await getDB();
  const all = await db.getAll("fridge");
  return all.filter((i) => i.household_id === householdId);
}
