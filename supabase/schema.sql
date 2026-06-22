-- =========================================================
-- MealSwipe — Schéma Supabase complet
-- À coller dans : Supabase Dashboard > SQL Editor > New query
-- =========================================================

-- Extension pour générer des UUID
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------
-- 1. PROFILES (extension de auth.users avec un pseudo)
-- ---------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  avatar_emoji text default '🙂',
  created_at timestamptz default now()
);

alter table profiles enable row level security;

create policy "Les profils sont visibles par tous les utilisateurs connectés"
  on profiles for select
  to authenticated
  using (true);

create policy "Un utilisateur peut modifier son propre profil"
  on profiles for update
  to authenticated
  using (auth.uid() = id);

create policy "Un utilisateur peut créer son propre profil"
  on profiles for insert
  to authenticated
  with check (auth.uid() = id);

-- Création automatique du profil à l'inscription
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ---------------------------------------------------------
-- 2. HOUSEHOLDS (foyers / familles)
-- ---------------------------------------------------------
create table households (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_code text unique not null default substr(md5(random()::text), 1, 8),
  created_by uuid references auth.users(id),
  created_at timestamptz default now()
);

alter table households enable row level security;

-- ---------------------------------------------------------
-- 3. HOUSEHOLD_MEMBERS (liaison utilisateur <-> foyer)
-- ---------------------------------------------------------
create table household_members (
  household_id uuid references households(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('admin', 'member')),
  joined_at timestamptz default now(),
  primary key (household_id, user_id)
);

alter table household_members enable row level security;

-- Fonction utilitaire : l'utilisateur courant est-il membre de ce foyer ?
create or replace function is_household_member(h_id uuid)
returns boolean as $$
  select exists (
    select 1 from household_members
    where household_id = h_id and user_id = auth.uid()
  );
$$ language sql security definer stable;

-- Fonction utilitaire : l'utilisateur courant est-il admin de ce foyer ?
create or replace function is_household_admin(h_id uuid)
returns boolean as $$
  select exists (
    select 1 from household_members
    where household_id = h_id and user_id = auth.uid() and role = 'admin'
  );
$$ language sql security definer stable;

-- Policies households
create policy "Voir les foyers dont on est membre"
  on households for select
  to authenticated
  using (is_household_member(id));

create policy "Créer un foyer"
  on households for insert
  to authenticated
  with check (created_by = auth.uid());

create policy "L'admin du foyer peut le modifier"
  on households for update
  to authenticated
  using (is_household_admin(id));

-- Policies household_members
create policy "Voir les membres de ses propres foyers"
  on household_members for select
  to authenticated
  using (is_household_member(household_id));

create policy "Rejoindre un foyer (s'auto-ajouter)"
  on household_members for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "Un admin peut gérer les membres"
  on household_members for delete
  to authenticated
  using (is_household_admin(household_id) or user_id = auth.uid());

-- Quand on crée un foyer, on en devient automatiquement admin
create or replace function handle_new_household()
returns trigger as $$
begin
  insert into household_members (household_id, user_id, role)
  values (new.id, new.created_by, 'admin');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_household_created
  after insert on households
  for each row execute function handle_new_household();

-- ---------------------------------------------------------
-- 4. DISHES (plats)
-- ---------------------------------------------------------
create table dishes (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  name text not null,
  image_url text,
  category text not null check (category in ('viande', 'poisson', 'vegetarien', 'pates', 'salades', 'desserts')),
  prep_time int not null default 30, -- en minutes
  difficulty text not null default 'facile' check (difficulty in ('facile', 'moyen', 'difficile')),
  tags text[] default '{}', -- healthy, rapide, economique...
  ingredients text[] default '{}', -- pour le mode frigo
  created_by uuid references auth.users(id),
  created_at timestamptz default now()
);

alter table dishes enable row level security;

create policy "Voir les plats de ses foyers"
  on dishes for select
  to authenticated
  using (is_household_member(household_id));

create policy "Un membre peut ajouter un plat"
  on dishes for insert
  to authenticated
  with check (is_household_member(household_id));

create policy "Un membre peut modifier un plat"
  on dishes for update
  to authenticated
  using (is_household_member(household_id));

create policy "Un membre peut supprimer un plat"
  on dishes for delete
  to authenticated
  using (is_household_member(household_id));

-- ---------------------------------------------------------
-- 5. SWIPES (votes)
-- ---------------------------------------------------------
create table swipes (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  dish_id uuid not null references dishes(id) on delete cascade,
  vote text not null check (vote in ('yes', 'no', 'maybe')),
  created_at timestamptz default now(),
  unique (user_id, dish_id) -- un seul vote actif par plat et par personne
);

alter table swipes enable row level security;

create policy "Voir les votes de son foyer"
  on swipes for select
  to authenticated
  using (is_household_member(household_id));

create policy "Voter sur un plat"
  on swipes for insert
  to authenticated
  with check (user_id = auth.uid() and is_household_member(household_id));

create policy "Modifier son propre vote"
  on swipes for update
  to authenticated
  using (user_id = auth.uid());

create policy "Supprimer son propre vote"
  on swipes for delete
  to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------
-- 6. FAVORITES
-- ---------------------------------------------------------
create table favorites (
  user_id uuid references auth.users(id) on delete cascade,
  dish_id uuid references dishes(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (user_id, dish_id)
);

alter table favorites enable row level security;

create policy "Voir ses propres favoris"
  on favorites for select
  to authenticated
  using (user_id = auth.uid());

create policy "Ajouter un favori"
  on favorites for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "Retirer un favori"
  on favorites for delete
  to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------
-- 7. WEEKLY_MENUS (planning généré)
-- ---------------------------------------------------------
create table weekly_menus (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  week_start date not null, -- date du lundi de la semaine
  assignments jsonb not null default '{}', -- { "lundi": "dish_uuid", "mardi": "dish_uuid", ... }
  created_at timestamptz default now(),
  unique (household_id, week_start)
);

alter table weekly_menus enable row level security;

create policy "Voir le menu de son foyer"
  on weekly_menus for select
  to authenticated
  using (is_household_member(household_id));

create policy "Créer/modifier le menu de son foyer"
  on weekly_menus for insert
  to authenticated
  with check (is_household_member(household_id));

create policy "Mettre à jour le menu de son foyer"
  on weekly_menus for update
  to authenticated
  using (is_household_member(household_id));

-- ---------------------------------------------------------
-- 8. FRIDGE_ITEMS (mode frigo)
-- ---------------------------------------------------------
create table fridge_items (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  ingredient_name text not null,
  added_by uuid references auth.users(id),
  created_at timestamptz default now()
);

alter table fridge_items enable row level security;

create policy "Voir le frigo de son foyer"
  on fridge_items for select
  to authenticated
  using (is_household_member(household_id));

create policy "Ajouter un ingrédient au frigo"
  on fridge_items for insert
  to authenticated
  with check (is_household_member(household_id));

create policy "Retirer un ingrédient du frigo"
  on fridge_items for delete
  to authenticated
  using (is_household_member(household_id));

-- ---------------------------------------------------------
-- 9. STORAGE (photos des plats)
-- ---------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('dish-images', 'dish-images', true)
on conflict (id) do nothing;

create policy "Les images de plats sont publiques en lecture"
  on storage.objects for select
  to public
  using (bucket_id = 'dish-images');

create policy "Les utilisateurs connectés peuvent uploader des images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'dish-images');

create policy "Les utilisateurs connectés peuvent supprimer leurs images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'dish-images');

-- ---------------------------------------------------------
-- 10. INDEX pour les perfs
-- ---------------------------------------------------------
create index idx_dishes_household on dishes(household_id);
create index idx_swipes_household_dish on swipes(household_id, dish_id);
create index idx_swipes_user on swipes(user_id);
create index idx_fridge_household on fridge_items(household_id);
create index idx_menus_household_week on weekly_menus(household_id, week_start);

-- =========================================================
-- Fin du schéma. 
-- Pense à activer "Realtime" sur les tables swipes et dishes
-- si tu veux la synchro live (Database > Replication dans Supabase)
-- =========================================================
