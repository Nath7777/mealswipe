"use client";

import { useEffect, useState, useCallback } from "react";
import { AppShell } from "@/components/app-shell";
import { useHouseholds } from "@/lib/hooks/use-households";
import { createClient } from "@/lib/supabase/client";
import { cacheFridgeItems, getCachedFridgeItems } from "@/lib/db/offline";
import type { FridgeItem } from "@/lib/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Refrigerator, X, Loader2 } from "lucide-react";

const COMMON_INGREDIENTS = [
  "poulet", "bœuf", "porc", "riz", "pâtes", "tomates", "oignon",
  "ail", "pommes de terre", "carottes", "œufs", "lait", "fromage",
  "crème fraîche", "courgettes", "poivrons", "saumon", "thon",
];

export default function FridgePage() {
  const { activeHousehold, loading: householdsLoading } = useHouseholds();
  const [items, setItems] = useState<FridgeItem[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  const loadItems = useCallback(async () => {
    if (!activeHousehold) return;
    setLoading(true);

    if (navigator.onLine) {
      const supabase = createClient();
      const { data } = await supabase
        .from("fridge_items")
        .select("*")
        .eq("household_id", activeHousehold.id);
      const list = (data as FridgeItem[]) ?? [];
      setItems(list);
      await cacheFridgeItems(list, activeHousehold.id);
    } else {
      const cached = await getCachedFridgeItems(activeHousehold.id);
      setItems(cached);
    }
    setLoading(false);
  }, [activeHousehold]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadItems();
  }, [loadItems]);

  async function addItem(name: string) {
    const clean = name.trim().toLowerCase();
    if (!clean || !activeHousehold) return;
    if (items.some((i) => i.ingredient_name === clean)) {
      setInput("");
      return;
    }

    setAdding(true);
    const supabase = createClient();
    const { data: userData } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from("fridge_items")
      .insert({
        household_id: activeHousehold.id,
        ingredient_name: clean,
        added_by: userData.user?.id,
      })
      .select()
      .single();

    if (!error && data) {
      setItems((prev) => [...prev, data as FridgeItem]);
    }
    setInput("");
    setAdding(false);
  }

  async function removeItem(id: string) {
    setItems((prev) => prev.filter((i) => i.id !== id));
    const supabase = createClient();
    await supabase.from("fridge_items").delete().eq("id", id);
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
        <div className="mb-1 flex items-center gap-2">
          <Refrigerator className="h-5 w-5 text-sauge" />
          <h1 className="font-display text-xl font-semibold text-cream">
            Mode frigo
          </h1>
        </div>
        <p className="mb-5 text-sm text-base-400">
          Indique ce que tu as sous la main. Le menu ne proposera que des
          plats compatibles.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            addItem(input);
          }}
          className="mb-4 flex gap-2"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="ex: poulet, riz, tomates…"
            className="flex-1"
          />
          <Button type="submit" loading={adding}>
            Ajouter
          </Button>
        </form>

        {items.length > 0 && (
          <div className="mb-6 flex flex-wrap gap-2">
            {items.map((item) => (
              <button
                key={item.id}
                onClick={() => removeItem(item.id)}
                className="flex items-center gap-1.5 rounded-full bg-sauge-dim px-3 py-1.5 text-sm text-sauge"
              >
                {item.ingredient_name}
                <X className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>
        )}

        <p className="mb-2 font-data text-xs uppercase tracking-wider text-base-400">
          Suggestions rapides
        </p>
        <div className="flex flex-wrap gap-2">
          {COMMON_INGREDIENTS.filter(
            (ing) => !items.some((i) => i.ingredient_name === ing)
          ).map((ing) => (
            <button
              key={ing}
              onClick={() => addItem(ing)}
              className="rounded-full border border-base-700 px-3 py-1.5 text-sm text-base-400 hover:border-sauge hover:text-sauge"
            >
              + {ing}
            </button>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
