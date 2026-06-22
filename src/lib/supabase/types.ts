export type Category =
  | "viande"
  | "poisson"
  | "vegetarien"
  | "pates"
  | "salades"
  | "desserts";

export type Difficulty = "facile" | "moyen" | "difficile";
export type Vote = "yes" | "no" | "maybe";
export type Role = "admin" | "member";

export type Dish = {
  id: string;
  household_id: string;
  name: string;
  image_url: string | null;
  category: Category;
  prep_time: number;
  difficulty: Difficulty;
  tags: string[];
  ingredients: string[];
  created_by: string | null;
  created_at: string;
};

export type Profile = {
  id: string;
  display_name: string;
  avatar_emoji: string;
  created_at: string;
};

export type Household = {
  id: string;
  name: string;
  invite_code: string;
  created_by: string | null;
  created_at: string;
};

export type HouseholdMember = {
  household_id: string;
  user_id: string;
  role: Role;
  joined_at: string;
  profile?: Profile;
};

export type Swipe = {
  id: string;
  household_id: string;
  user_id: string;
  dish_id: string;
  vote: Vote;
  created_at: string;
};

export type Favorite = {
  user_id: string;
  dish_id: string;
  created_at: string;
};

export type WeeklyMenu = {
  id: string;
  household_id: string;
  week_start: string;
  assignments: Record<string, string>; // { lundi: dish_id, ... }
  created_at: string;
};

export type FridgeItem = {
  id: string;
  household_id: string;
  ingredient_name: string;
  added_by: string | null;
  created_at: string;
};

export const CATEGORY_LABELS: Record<Category, string> = {
  viande: "Viande",
  poisson: "Poisson",
  vegetarien: "Végétarien",
  pates: "Pâtes",
  salades: "Salades",
  desserts: "Desserts",
};

export const CATEGORY_EMOJI: Record<Category, string> = {
  viande: "🥩",
  poisson: "🐟",
  vegetarien: "🥦",
  pates: "🍝",
  salades: "🥗",
  desserts: "🍰",
};

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  facile: "Facile",
  moyen: "Moyen",
  difficile: "Difficile",
};

export const DAYS_OF_WEEK = [
  "lundi",
  "mardi",
  "mercredi",
  "jeudi",
  "vendredi",
  "samedi",
  "dimanche",
] as const;

export type DayOfWeek = (typeof DAYS_OF_WEEK)[number];

export const DAY_LABELS: Record<DayOfWeek, string> = {
  lundi: "Lundi",
  mardi: "Mardi",
  mercredi: "Mercredi",
  jeudi: "Jeudi",
  vendredi: "Vendredi",
  samedi: "Samedi",
  dimanche: "Dimanche",
};

// Type Database généré manuellement à partir de supabase/schema.sql,
// au format GenericSchema attendu par @supabase/postgrest-js
// (Tables avec Row/Insert/Update/Relationships, plus Views et Functions).
type Table<Row, Insert> = {
  Row: Row;
  Insert: Insert;
  Update: Partial<Row>;
  Relationships: [];
};

export interface Database {
  public: {
    Tables: {
      profiles: Table<
        Profile,
        Partial<Profile> & { id: string; display_name: string }
      >;
      households: Table<Household, Partial<Household> & { name: string }>;
      household_members: Table<
        HouseholdMember,
        Partial<HouseholdMember> & { household_id: string; user_id: string }
      >;
      dishes: Table<
        Dish,
        Partial<Dish> & {
          household_id: string;
          name: string;
          category: Category;
        }
      >;
      swipes: Table<
        Swipe,
        Partial<Swipe> & {
          household_id: string;
          user_id: string;
          dish_id: string;
          vote: Vote;
        }
      >;
      favorites: Table<
        Favorite,
        Partial<Favorite> & { user_id: string; dish_id: string }
      >;
      weekly_menus: Table<
        WeeklyMenu,
        Partial<WeeklyMenu> & { household_id: string; week_start: string }
      >;
      fridge_items: Table<
        FridgeItem,
        Partial<FridgeItem> & { household_id: string; ingredient_name: string }
      >;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
  };
};
