"use client";

import { useEffect, useState, useCallback } from "react";
import { AppShell } from "@/components/app-shell";
import { useHouseholds } from "@/lib/hooks/use-households";
import { createClient } from "@/lib/supabase/client";
import {
  CATEGORY_EMOJI,
  CATEGORY_LABELS,
  type Dish,
} from "@/lib/supabase/types";
import { Heart, Loader2, Clock } from "lucide-react";

export default function FavoritesPage() {
  const { userId, loading: householdsLoading } = useHouseholds();
  const [favorites, setFavorites] = useState<Dish[]>([]);
  const [loading, setLoading] = useState(true);

  const loadFavorites = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    const supabase = createClient();
    const { data } = await supabase
      .from("favorites")
      .select("dish_id, dishes(*)")
      .eq("user_id", userId);

    const dishes: Dish[] = ((data ?? []) as { dishes: Dish | null }[])
      .map((f) => f.dishes)
      .filter((d): d is Dish => d !== null);
    setFavorites(dishes);
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadFavorites();
  }, [loadFavorites]);

  async function removeFavorite(dishId: string) {
    if (!userId) return;
    const supabase = createClient();
    await supabase
      .from("favorites")
      .delete()
      .eq("user_id", userId)
      .eq("dish_id", dishId);
    setFavorites((prev) => prev.filter((d) => d.id !== dishId));
  }

  if (householdsLoading || loading) {
    return (
      <AppShell>
        <div className="flex flex-1 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-base-400" />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="flex flex-1 flex-col p-4">
        <h1 className="mb-4 font-display text-xl font-semibold text-cream">
          Mes favoris
        </h1>

        {favorites.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
            <Heart className="h-10 w-10 text-base-600" />
            <div>
              <p className="font-medium text-cream">Aucun favori pour l&apos;instant</p>
              <p className="text-sm text-base-400 max-w-xs">
                Double-tape un plat en swipant pour l&apos;ajouter ici.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {favorites.map((dish) => (
              <div
                key={dish.id}
                className="overflow-hidden rounded-2xl border border-base-800 bg-base-900"
              >
                <div className="relative h-28 w-full bg-base-800">
                  {dish.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={dish.image_url}
                      alt={dish.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-3xl">
                      {CATEGORY_EMOJI[dish.category]}
                    </div>
                  )}
                  <button
                    onClick={() => removeFavorite(dish.id)}
                    className="absolute right-2 top-2 rounded-full bg-base-950/70 p-1.5"
                  >
                    <Heart className="h-4 w-4 fill-paprika text-paprika" />
                  </button>
                </div>
                <div className="p-3">
                  <p className="truncate text-sm font-medium text-cream">
                    {dish.name}
                  </p>
                  <div className="mt-1 flex items-center gap-2 font-data text-[11px] text-base-400">
                    <span>{CATEGORY_LABELS[dish.category]}</span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {dish.prep_time}min
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
