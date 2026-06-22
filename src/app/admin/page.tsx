"use client";

import { useEffect, useState, useCallback } from "react";
import { AppShell } from "@/components/app-shell";
import { useHouseholds } from "@/lib/hooks/use-households";
import { createClient } from "@/lib/supabase/client";
import { DishForm } from "@/components/admin/dish-form";
import { Button } from "@/components/ui/button";
import {
  CATEGORY_EMOJI,
  CATEGORY_LABELS,
  type Category,
  type Dish,
} from "@/lib/supabase/types";
import { Plus, Pencil, Trash2, Clock, Loader2, ChefHat } from "lucide-react";

export default function AdminPage() {
  const { activeHousehold, loading: householdsLoading } = useHouseholds();
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Category | "tous">("tous");
  const [formOpen, setFormOpen] = useState(false);
  const [editingDish, setEditingDish] = useState<Dish | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadDishes = useCallback(async () => {
    if (!activeHousehold) return;
    setLoading(true);
    const supabase = createClient();
    const { data } = await supabase
      .from("dishes")
      .select("*")
      .eq("household_id", activeHousehold.id)
      .order("created_at", { ascending: false });
    setDishes((data as Dish[]) ?? []);
    setLoading(false);
  }, [activeHousehold]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadDishes();
  }, [loadDishes]);

  async function handleDelete(id: string) {
    setDeletingId(id);
    const supabase = createClient();
    await supabase.from("dishes").delete().eq("id", id);
    setDishes((prev) => prev.filter((d) => d.id !== id));
    setDeletingId(null);
  }

  const filtered = filter === "tous" ? dishes : dishes.filter((d) => d.category === filter);

  if (householdsLoading) {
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
        <div className="mb-4 flex items-center justify-between">
          <h1 className="font-display text-xl font-semibold text-cream">
            Plats du foyer
          </h1>
          <Button
            size="sm"
            onClick={() => {
              setEditingDish(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Ajouter
          </Button>
        </div>

        {/* Filtres catégories */}
        <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setFilter("tous")}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium ${
              filter === "tous"
                ? "border-saffron bg-saffron-dim text-saffron"
                : "border-base-700 text-base-400"
            }`}
          >
            Tous ({dishes.length})
          </button>
          {(Object.keys(CATEGORY_LABELS) as Category[]).map((c) => {
            const count = dishes.filter((d) => d.category === c).length;
            if (count === 0) return null;
            return (
              <button
                key={c}
                onClick={() => setFilter(c)}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium ${
                  filter === c
                    ? "border-saffron bg-saffron-dim text-saffron"
                    : "border-base-700 text-base-400"
                }`}
              >
                {CATEGORY_EMOJI[c]} {CATEGORY_LABELS[c]} ({count})
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="flex flex-1 items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-base-400" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
            <ChefHat className="h-10 w-10 text-base-600" />
            <div>
              <p className="font-medium text-cream">Aucun plat ici</p>
              <p className="text-sm text-base-400">
                Ajoute ton premier plat pour commencer.
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {filtered.map((dish) => (
              <div
                key={dish.id}
                className="flex items-center gap-3 rounded-2xl border border-base-800 bg-base-900 p-3"
              >
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-base-800 text-2xl">
                  {dish.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={dish.image_url}
                      alt={dish.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    CATEGORY_EMOJI[dish.category]
                  )}
                </div>
                <div className="flex-1 overflow-hidden">
                  <p className="truncate font-medium text-cream">{dish.name}</p>
                  <div className="flex items-center gap-2 font-data text-xs text-base-400">
                    <span>{CATEGORY_LABELS[dish.category]}</span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {dish.prep_time}min
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setEditingDish(dish);
                    setFormOpen(true);
                  }}
                  className="rounded-lg p-2 text-base-400 hover:bg-base-800 hover:text-saffron"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDelete(dish.id)}
                  disabled={deletingId === dish.id}
                  className="rounded-lg p-2 text-base-400 hover:bg-base-800 hover:text-paprika"
                >
                  {deletingId === dish.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {formOpen && activeHousehold && (
        <DishForm
          householdId={activeHousehold.id}
          dish={editingDish}
          onClose={() => setFormOpen(false)}
          onSaved={() => {
            setFormOpen(false);
            loadDishes();
          }}
        />
      )}
    </AppShell>
  );
}
