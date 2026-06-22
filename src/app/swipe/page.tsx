"use client";

import { useEffect, useState, useCallback } from "react";
import { AppShell } from "@/components/app-shell";
import { DishCard, type SwipeDirection } from "@/components/swipe/dish-card";
import { SwipeActions } from "@/components/swipe/swipe-actions";
import { useHouseholds } from "@/lib/hooks/use-households";
import { createClient } from "@/lib/supabase/client";
import {
  cacheDishes,
  getCachedDishes,
  queueSwipe,
  getPendingSwipeCount,
} from "@/lib/db/offline";
import { syncPendingSwipes } from "@/lib/sync";
import { useAppStore } from "@/lib/store/app-store";
import type { Dish } from "@/lib/supabase/types";
import { Loader2, PartyPopper } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { notifyRemainingDishes } from "@/lib/hooks/use-notifications";

export default function SwipePage() {
  const { activeHousehold, userId, loading: householdsLoading } = useHouseholds();
  const setPendingSwipeCount = useAppStore((s) => s.setPendingSwipeCount);

  const [dishes, setDishes] = useState<Dish[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadDishes = useCallback(async () => {
    if (!activeHousehold || !userId) return;
    setLoading(true);

    const supabase = createClient();

    // Récupère les plats déjà swipés par l'utilisateur pour les exclure.
    const { data: existingSwipes } = await supabase
      .from("swipes")
      .select("dish_id")
      .eq("user_id", userId)
      .eq("household_id", activeHousehold.id);

    const swipedIds = new Set((existingSwipes ?? []).map((s) => s.dish_id));

    let dishList: Dish[] = [];

    if (navigator.onLine) {
      const { data, error } = await supabase
        .from("dishes")
        .select("*")
        .eq("household_id", activeHousehold.id);

      if (!error && data) {
        dishList = data as Dish[];
        await cacheDishes(dishList);
      } else {
        dishList = await getCachedDishes(activeHousehold.id);
      }

      const { data: favs } = await supabase
        .from("favorites")
        .select("dish_id")
        .eq("user_id", userId);
      setFavoriteIds(new Set((favs ?? []).map((f) => f.dish_id)));
    } else {
      dishList = await getCachedDishes(activeHousehold.id);
    }

    const remaining = dishList.filter((d) => !swipedIds.has(d.id));
    setDishes(remaining);
    setCurrentIndex(0);
    setLoading(false);
  }, [activeHousehold, userId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadDishes();
  }, [loadDishes]);

  useEffect(() => {
    getPendingSwipeCount().then(setPendingSwipeCount);
  }, [setPendingSwipeCount]);

  const recordVote = useCallback(
    async (dishId: string, vote: "yes" | "no" | "maybe") => {
      if (!activeHousehold || !userId) return;

      const swipeData = {
        household_id: activeHousehold.id,
        user_id: userId,
        dish_id: dishId,
        vote,
        created_at: new Date().toISOString(),
      };

      if (navigator.onLine) {
        const supabase = createClient();
        const { error } = await supabase
          .from("swipes")
          .upsert(swipeData, { onConflict: "user_id,dish_id" });
        if (error) {
          await queueSwipe(swipeData);
          const count = await getPendingSwipeCount();
          setPendingSwipeCount(count);
        }
      } else {
        await queueSwipe(swipeData);
        const count = await getPendingSwipeCount();
        setPendingSwipeCount(count);
      }
    },
    [activeHousehold, userId, setPendingSwipeCount]
  );

  const toggleFavorite = useCallback(
    async (dishId: string) => {
      if (!userId) return;
      const supabase = createClient();
      const isFav = favoriteIds.has(dishId);

      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (isFav) next.delete(dishId);
        else next.add(dishId);
        return next;
      });

      if (isFav) {
        await supabase
          .from("favorites")
          .delete()
          .eq("user_id", userId)
          .eq("dish_id", dishId);
      } else {
        await supabase
          .from("favorites")
          .insert({ user_id: userId, dish_id: dishId });
      }
    },
    [userId, favoriteIds]
  );

  function handleSwipe(dish: Dish, direction: SwipeDirection) {
    const vote = direction === "right" ? "yes" : direction === "left" ? "no" : "maybe";
    recordVote(dish.id, vote);
    setCurrentIndex((i) => i + 1);
  }

  useEffect(() => {
    function handleOnline() {
      syncPendingSwipes().then(() =>
        getPendingSwipeCount().then(setPendingSwipeCount)
      );
    }
    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
  }, [setPendingSwipeCount]);

  useEffect(() => {
    function handleVisibility() {
      if (document.visibilityState === "hidden") {
        const remaining = dishes.length - currentIndex;
        if (remaining > 0) {
          notifyRemainingDishes(remaining);
        }
      }
    }
    document.addEventListener("visibilitychange", handleVisibility);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibility);
  }, [dishes.length, currentIndex]);

  if (householdsLoading || loading) {
    return (
      <AppShell>
        <div className="flex flex-1 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-base-400" />
        </div>
      </AppShell>
    );
  }

  const visibleDishes = dishes.slice(currentIndex, currentIndex + 3);
  const currentDish = dishes[currentIndex];

  return (
    <AppShell>
      <div className="flex flex-1 flex-col px-4 pt-4">
        {dishes.length === 0 ? (
          <EmptyState hasNoDishesAtAll={dishes.length === 0} />
        ) : !currentDish ? (
          <DoneState remaining={0} />
        ) : (
          <>
            <div className="relative mx-auto w-full max-w-sm flex-1" style={{ minHeight: 480 }}>
              {visibleDishes.map((dish, i) => (
                <DishCard
                  key={dish.id}
                  dish={dish}
                  active={i === 0}
                  zIndex={visibleDishes.length - i}
                  isFavorite={favoriteIds.has(dish.id)}
                  onSwipe={(dir) => handleSwipe(dish, dir)}
                  onDoubleTap={() => toggleFavorite(dish.id)}
                />
              ))}
            </div>

            <div className="mx-auto w-full max-w-sm pb-6">
              <SwipeActions
                onNo={() => handleSwipe(currentDish, "left")}
                onMaybe={() => handleSwipe(currentDish, "up")}
                onYes={() => handleSwipe(currentDish, "right")}
                onFavorite={() => toggleFavorite(currentDish.id)}
              />
              <p className="text-center font-data text-xs text-base-600">
                {dishes.length - currentIndex} plat
                {dishes.length - currentIndex > 1 ? "s" : ""} restant
                {dishes.length - currentIndex > 1 ? "s" : ""}
              </p>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}

function EmptyState({ hasNoDishesAtAll }: { hasNoDishesAtAll: boolean }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center px-6">
      <PartyPopper className="h-10 w-10 text-saffron" />
      <div>
        <h2 className="font-display text-xl font-semibold text-cream">
          {hasNoDishesAtAll ? "Aucun plat à swiper" : "Tout est swipé !"}
        </h2>
        <p className="mt-1 text-sm text-base-400 max-w-xs">
          {hasNoDishesAtAll
            ? "Ajoute des plats depuis l'onglet « Plats » pour commencer à swiper."
            : "Tu as voté sur tous les plats disponibles. Va voir le menu généré, ou ajoute de nouveaux plats."}
        </p>
      </div>
      <div className="flex gap-3">
        <Link href="/admin">
          <Button variant="secondary">Ajouter des plats</Button>
        </Link>
        <Link href="/menu">
          <Button>Voir le menu</Button>
        </Link>
      </div>
    </div>
  );
}

function DoneState({ remaining }: { remaining: number }) {
  return <EmptyState hasNoDishesAtAll={remaining > 0 ? false : false} />;
}
