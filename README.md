# MealSwipe 🍽️

Application web progressive (PWA) pour décider des repas de la semaine en
famille, à la manière d'un Tinder des plats : swipe à gauche pour refuser,
à droite pour valider, vers le haut pour "pourquoi pas", double-tap pour
mettre en favori. L'appli génère ensuite automatiquement le menu de la
semaine, en tenant compte de tous les membres du foyer.

## Fonctionnalités

- **Swipe des plats** avec gestes tactiles (Framer Motion) + boutons
- **Plusieurs foyers** : un même compte peut appartenir à plusieurs familles
  (ex: famille paternelle ET maternelle), avec un sélecteur de foyer actif
- **Admin des plats** : ajout/modification/suppression, catégories, photo,
  temps de préparation, difficulté, tags, ingrédients
- **Favoris** (double-tap pendant le swipe)
- **Génération automatique du menu de la semaine**, avec calcul de
  consensus entre tous les membres du foyer (unanimité, majorité, refus)
- **Mode frigo** : indique les ingrédients disponibles, l'appli filtre les
  plats compatibles
- **PWA complète** : installable, fonctionne hors ligne (les swipes faits
  sans réseau sont mis en file et synchronisés au retour de la connexion),
  notifications locales de rappel

## Stack technique

- **Frontend** : Next.js 16 (App Router), Tailwind CSS v4, Framer Motion
- **Backend** : Supabase (PostgreSQL + Auth + Storage + Row Level Security)
- **Offline** : IndexedDB (via `idb`) + Service Worker fait main
- **État global léger** : Zustand (persisté en localStorage pour le foyer actif)

## Installation

### 1. Prérequis

- Node.js 20+ et npm
- Un compte [Supabase](https://supabase.com) (gratuit, pas de carte bancaire
  nécessaire pour ce projet — le palier gratuit suffit largement pour un
  usage familial)

### 2. Créer le projet Supabase

1. Va sur [supabase.com](https://supabase.com) et crée un nouveau projet
   (choisis une région proche de toi, ex. `eu-west-3` pour Paris)
2. Une fois le projet créé, va dans **SQL Editor** (menu de gauche)
3. Clique sur **New query**, colle l'intégralité du contenu du fichier
   [`supabase/schema.sql`](./supabase/schema.sql) de ce projet, puis clique
   sur **Run**
4. Va dans **Project Settings > API** et récupère :
   - `Project URL` (ex: `https://xxxxx.supabase.co`)
   - `anon public` key (commence par `eyJ...`)

### 3. Configurer le projet local

```bash
npm install
cp .env.example .env.local
```

Édite `.env.local` et remplace les valeurs par celles récupérées à l'étape
précédente :

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

### 4. (Optionnel mais recommandé) Activer la confirmation email

Par défaut, Supabase exige une confirmation par email à l'inscription.
Pour un usage familial simple, tu peux la désactiver :

1. Dans le dashboard Supabase : **Authentication > Providers > Email**
2. Désactive **"Confirm email"**

Si tu préfères garder la confirmation email active, c'est totalement
possible aussi — l'appli gère les deux cas (elle affichera un message
"vérifie tes emails" après inscription si la confirmation est active).

### 5. Lancer le projet

```bash
npm run dev
```

Ouvre [http://localhost:3000](http://localhost:3000). Crée ton compte,
crée ton foyer, ajoute quelques plats depuis l'onglet "Plats", puis va
swiper !

### 6. Installer comme application (PWA)

- **Sur mobile (Android/Chrome)** : un bandeau "Installer l'application"
  apparaît automatiquement, ou via le menu ⋮ > "Ajouter à l'écran d'accueil"
- **Sur iPhone (Safari)** : bouton de partage > "Sur l'écran d'accueil"
- **Sur ordinateur (Chrome/Edge)** : icône d'installation dans la barre
  d'adresse

## Inviter sa famille

1. Va dans **Réglages**, copie le **code d'invitation** du foyer
2. Partage ce code (SMS, message...) à un membre de ta famille
3. Cette personne crée son compte, puis choisit "Rejoindre un foyer" et
   entre le code

Une même personne peut créer ou rejoindre plusieurs foyers (par exemple,
un frère et une sœur dans la famille A et B, mais leur père seulement dans
A et leur mère seulement dans B) — il suffit de basculer entre foyers via
le sélecteur en haut de l'écran.

## Déploiement en production

Le plus simple est [Vercel](https://vercel.com) (gratuit pour un usage
personnel) :

1. Pousse ce projet sur un repo GitHub
2. Connecte le repo sur Vercel
3. Ajoute les variables d'environnement `NEXT_PUBLIC_SUPABASE_URL` et
   `NEXT_PUBLIC_SUPABASE_ANON_KEY` dans les réglages du projet Vercel
4. Déploie

Pense aussi à ajouter l'URL de production dans Supabase :
**Authentication > URL Configuration > Site URL** et **Redirect URLs**.

## Structure du projet

```
src/
  app/                  Pages (App Router Next.js)
    login/, signup/     Authentification
    onboarding/         Créer/rejoindre un foyer
    swipe/              Écran principal de swipe
    admin/              Gestion des plats (CRUD)
    favorites/          Plats favoris
    menu/                Menu de la semaine + tableau de consensus
    fridge/             Mode frigo
    settings/           Réglages, foyers, invitation, déconnexion
  components/           Composants UI réutilisables
  lib/
    supabase/           Clients Supabase (browser, middleware, types)
    db/offline.ts        Couche IndexedDB (cache + file d'attente offline)
    sync.ts              Logique de synchronisation des swipes en attente
    menu-generator.ts    Algorithme de consensus + génération du planning
    hooks/               Hooks React (foyers, notifications)
    store/               État global Zustand
supabase/
  schema.sql             Schéma complet à exécuter dans Supabase
public/
  manifest.json, sw.js    Fichiers PWA
```

## Notes sur le mode hors ligne

- Les **plats** sont mis en cache dans IndexedDB dès qu'ils sont chargés
  en ligne, ce qui permet de continuer à swiper sans réseau
- Les **votes (swipes)** faits hors ligne sont stockés dans une file
  d'attente locale et synchronisés automatiquement dès que la connexion
  revient (visible via le badge "Synchro X" en haut de l'écran)
- Le **mode frigo** fonctionne aussi hors ligne (cache local des
  ingrédients)
- Génération du **menu** et **upload de photos** nécessitent une connexion
  (ce sont des opérations qui nécessitent le serveur)
