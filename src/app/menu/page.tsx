"use client";

import { useEffect, useState, useCallback } from "react";
import { AppShell } from "@/components/app-shell";
import { useHouseholds } from "@/lib/hooks/use-households";
import { createClient } from "@/lib/supabase/client";
import {
  computeConsensus,
  filterByFridge,
  generateWeeklyMenu,
  type DishScore,
} from "@/lib/menu-generator";
import {
  CATEGORY_EMOJI,
  DAY_LABELS,
  DAYS_OF_WEEK,
  type Dish,
  type Swipe,
  type FridgeItem,
  type Profile,
  type WeeklyMenu,
} from "@/lib/supabase/types";
import { Button } from "@/components/ui/button";
import {
  Loader2,
  RefreshCw,
  Sparkles,
  ThumbsUp,
  ThumbsDown,
  Refrigerator,
} from "lucide-react";
import { format, startOfWeek } from "date-fns";
import { fr } from "date-fns/locale";

export default function MenuPage() {
  const { activeHousehold, loading: householdsLoading } = useHouseholds();
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [swipes, setSwipes] = useState<Swipe[]>([]);
  const [members, setMembers] = useState<Profile[]>([]);
  const [fridgeItems, setFridgeItems] = useState<FridgeItem[]>([]);
  const [useFridgeFilter, setUseFridgeFilter] = useState(false);
  const [menu, setMenu] = useState<WeeklyMenu | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [showTable, setShowTable] = useState(false);

  const weekStart = format(
    startOfWeek(new Date(), { weekStartsOn: 1 }),
    "yyyy-MM-dd"
  );

  const loadData = useCallback(async () => {
    if (!activeHousehold) return;
    setLoading(true);
    const supabase = createClient();

    const [dishesRes, swipesRes, membersRes, fridgeRes, menuRes] =
      await Promise.all([
        supabase.from("dishes").select("*").eq("household_id", activeHousehold.id),
        supabase.from("swipes").select("*").eq("household_id", activeHousehold.id),
        supabase
          .from("household_members")
          .select("user_id, profiles(*)")
          .eq("household_id", activeHousehold.id),
        supabase.from("fridge_items").select("*").eq("household_id", activeHousehold.id),
        supabase
          .from("weekly_menus")
          .select("*")
          .eq("household_id", activeHousehold.id)
          .eq("week_start", weekStart)
          .maybeSingle(),
      ]);

    setDishes((dishesRes.data as Dish[]) ?? []);
    setSwipes((swipesRes.data as Swipe[]) ?? []);
    setMembers(
      ((membersRes.data ?? []) as { profiles: Profile | null }[])
        .map((m) => m.profiles)
        .filter((p): p is Profile => p !== null)
    );
    setFridgeItems((fridgeRes.data as FridgeItem[]) ?? []);
    setMenu((menuRes.data as WeeklyMenu | null) ?? null);
    setLoading(false);
  }, [activeHousehold, weekStart]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, [loadData]);

  const memberIds = members.map((m) => m.id);
  let scores: DishScore[] = computeConsensus(dishes, swipes, memberIds);

  const eligibleDishes = useFridgeFilter
    ? filterByFridge(dishes, fridgeItems)
    : dishes;
  const eligibleIds = new Set(eligibleDishes.map((d) => d.id));
  scores = scores.filter((s) => eligibleIds.has(s.dish.id));

  async function handleGenerate() {
    if (!activeHousehold) return;
    setGenerating(true);

    const assignments = generateWeeklyMenu(scores);

    const supabase = createClient();
    const { data, error } = await supabase
      .from("weekly_menus")
      .upsert(
        {
          household_id: activeHousehold.id,
          week_start: weekStart,
          assignments,
        },
        { onConflict: "household_id,week_start" }
      )
      .select()
      .single();

    if (!error && data) {
      setMenu(data as WeeklyMenu);
    }
    setGenerating(false);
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

  const dishById = new Map(dishes.map((d) => [d.id, d]));

  return (
    <AppShell>
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1 flex items-center justify-between">
          <h1 className="font-display text-xl font-semibold text-cream">
            Menu de la semaine
          </h1>
        </div>
        <p className="mb-4 font-data text-xs text-base-400">
          Semaine du {format(new Date(weekStart), "d MMMM", { locale: fr })}
        </p>

        {/* Toggle frigo */}
        {fridgeItems.length > 0 && (
          <button
            onClick={() => setUseFridgeFilter((v) => !v)}
            className={`mb-4 flex items-center gap-2 self-start rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
              useFridgeFilter
                ? "border-sauge bg-sauge-dim text-sauge"
                : "border-base-700 text-base-400"
            }`}
          >
            <Refrigerator className="h-3.5 w-3.5" />
            Mode frigo {useFridgeFilter ? "activé" : "désactivé"} (
            {fridgeItems.length} ingrédients)
          </button>
        )}

        {/* Planning */}
        {menu ? (
          <div className="mb-5 flex flex-col gap-2">
            {DAYS_OF_WEEK.slice(0, 5).map((day) => {
              const dishId = menu.assignments[day];
              const dish = dishId ? dishById.get(dishId) : null;
              return (
                <div
                  key={day}
                  className="flex items-center gap-3 rounded-2xl border border-base-800 bg-base-900 p-3"
                >
                  <div className="w-24 shrink-0 font-data text-xs uppercase tracking-wide text-saffron">
                    {DAY_LABELS[day]}
                  </div>
                  {dish ? (
                    <>
                      <span className="text-xl">
                        {CATEGORY_EMOJI[dish.category]}
                      </span>
                      <span className="flex-1 truncate font-medium text-cream">
                        {dish.name}
                      </span>
                    </>
                  ) : (
                    <span className="flex-1 text-sm text-base-600">
                      Pas assez de plats validés
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mb-5 flex flex-1 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-base-700 p-8 text-center">
            <Sparkles className="h-8 w-8 text-saffron" />
            <p className="font-medium text-cream">
              Aucun menu généré cette semaine
            </p>
            <p className="text-sm text-base-400 max-w-xs">
              Swipez des plats puis générez automatiquement le planning des 5
              prochains jours.
            </p>
          </div>
        )}

        <Button onClick={handleGenerate} loading={generating} size="lg">
          <RefreshCw className="h-4 w-4" />
          {menu ? "Régénérer le menu" : "Générer le menu"}
        </Button>

        {members.length > 1 && (
          <button
            onClick={() => setShowTable((v) => !v)}
            className="mt-4 self-center text-sm text-base-400 hover:text-saffron"
          >
            {showTable ? "Cacher" : "Voir"} le tableau de consensus familial
          </button>
        )}

        {showTable && members.length > 1 && (
          <ConsensusTable scores={scores} members={members} swipes={swipes} />
        )}
      </div>
    </AppShell>
  );
}

function ConsensusTable({
  scores,
  members,
  swipes,
}: {
  scores: DishScore[];
  members: Profile[];
  swipes: Swipe[];
}) {
  const sorted = [...scores].sort((a, b) => b.score - a.score);

  function voteFor(dishId: string, userId: string) {
    return swipes.find((s) => s.dish_id === dishId && s.user_id === userId)
      ?.vote;
  }

  return (
    <div className="mt-4 overflow-x-auto rounded-2xl border border-base-800">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-base-800 bg-base-900">
            <th className="p-3 text-left font-data text-xs uppercase tracking-wide text-base-400">
              Plat
            </th>
            {members.map((m) => (
              <th
                key={m.id}
                className="p-3 text-center font-data text-xs uppercase tracking-wide text-base-400"
              >
                {m.display_name}
              </th>
            ))}
            <th className="p-3 text-center font-data text-xs uppercase tracking-wide text-base-400">
              Résultat
            </th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((s) => (
            <tr key={s.dish.id} className="border-b border-base-800 last:border-0">
              <td className="p-3 font-medium text-cream">{s.dish.name}</td>
              {members.map((m) => {
                const vote = voteFor(s.dish.id, m.id);
                return (
                  <td key={m.id} className="p-3 text-center">
                    {vote === "yes"
                      ? "❤️"
                      : vote === "no"
                        ? "❌"
                        : vote === "maybe"
                          ? "🤷"
                          : "—"}
                  </td>
                );
              })}
              <td className="p-3 text-center">
                {s.likedByAll ? (
                  <span className="inline-flex items-center gap-1 text-xs text-sauge">
                    <ThumbsUp className="h-3 w-3" /> Unanime
                  </span>
                ) : s.rejectedByAnyone ? (
                  <span className="inline-flex items-center gap-1 text-xs text-paprika">
                    <ThumbsDown className="h-3 w-3" /> Refusé
                  </span>
                ) : s.likedByMajority ? (
                  <span className="text-xs text-saffron">Majorité</span>
                ) : (
                  <span className="text-xs text-base-500">—</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
