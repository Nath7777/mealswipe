import type { Dish, Swipe, FridgeItem, DayOfWeek } from "@/lib/supabase/types";
import { DAYS_OF_WEEK } from "@/lib/supabase/types";

export interface DishScore {
  dish: Dish;
  likedByAll: boolean;
  likedByMajority: boolean;
  rejectedByAnyone: boolean;
  yesCount: number;
  maybeCount: number;
  noCount: number;
  totalVoters: number;
  score: number;
}

/**
 * Calcule, pour chaque plat, le consensus parmi tous les votants du foyer.
 */
export function computeConsensus(
  dishes: Dish[],
  swipes: Swipe[],
  memberIds: string[]
): DishScore[] {
  const totalVoters = memberIds.length;

  return dishes.map((dish) => {
    const dishSwipes = swipes.filter((s) => s.dish_id === dish.id);
    const yesCount = dishSwipes.filter((s) => s.vote === "yes").length;
    const maybeCount = dishSwipes.filter((s) => s.vote === "maybe").length;
    const noCount = dishSwipes.filter((s) => s.vote === "no").length;

    const votersWhoLiked = dishSwipes.filter((s) => s.vote === "yes").length;
    const likedByAll = totalVoters > 0 && votersWhoLiked === totalVoters;
    const likedByMajority =
      totalVoters > 0 && yesCount + maybeCount * 0.5 > totalVoters / 2;
    const rejectedByAnyone = noCount > 0;

    // Score pondéré : favorise l'unanimité, pénalise fortement un refus.
    const score =
      yesCount * 2 + maybeCount * 1 - noCount * 3 + (likedByAll ? 5 : 0);

    return {
      dish,
      likedByAll,
      likedByMajority,
      rejectedByAnyone,
      yesCount,
      maybeCount,
      noCount,
      totalVoters,
      score,
    };
  });
}

/**
 * Filtre les plats compatibles avec le contenu du frigo.
 * Un plat est compatible si au moins `minMatchRatio` de ses ingrédients
 * déclarés sont présents dans le frigo (ou si le plat n'a aucun ingrédient
 * déclaré, auquel cas on ne peut pas filtrer dessus).
 */
export function filterByFridge(
  dishes: Dish[],
  fridgeItems: FridgeItem[],
  minMatchRatio = 0.6
): Dish[] {
  if (fridgeItems.length === 0) return dishes;

  const fridgeSet = new Set(
    fridgeItems.map((f) => f.ingredient_name.trim().toLowerCase())
  );

  return dishes.filter((dish) => {
    if (!dish.ingredients || dish.ingredients.length === 0) return true;
    const matches = dish.ingredients.filter((ing) =>
      fridgeSet.has(ing.trim().toLowerCase())
    ).length;
    return matches / dish.ingredients.length >= minMatchRatio;
  });
}

/**
 * Génère un planning de la semaine en répartissant les meilleurs plats
 * sur les jours, en essayant de varier les catégories d'un jour à l'autre.
 */
export function generateWeeklyMenu(
  scores: DishScore[],
  days: DayOfWeek[] = DAYS_OF_WEEK.slice(0, 5) as unknown as DayOfWeek[]
): Record<string, string> {
  // On exclut les plats refusés par quelqu'un et on trie par score décroissant.
  const eligible = scores
    .filter((s) => !s.rejectedByAnyone || s.yesCount > 0)
    .sort((a, b) => b.score - a.score);

  const assignments: Record<string, string> = {};
  const usedCategories: string[] = [];
  const usedDishIds = new Set<string>();

  for (const day of days) {
    // Cherche le meilleur plat pas encore utilisé, en évitant si possible
    // de répéter la catégorie du jour précédent.
    const lastCategory = usedCategories[usedCategories.length - 1];

    let candidate = eligible.find(
      (s) => !usedDishIds.has(s.dish.id) && s.dish.category !== lastCategory
    );

    if (!candidate) {
      candidate = eligible.find((s) => !usedDishIds.has(s.dish.id));
    }

    if (candidate) {
      assignments[day] = candidate.dish.id;
      usedDishIds.add(candidate.dish.id);
      usedCategories.push(candidate.dish.category);
    }
  }

  return assignments;
}
