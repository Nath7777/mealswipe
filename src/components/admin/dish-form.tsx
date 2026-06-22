"use client";

import { useState, useRef } from "react";
import { X, Upload, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import {
  CATEGORY_LABELS,
  DIFFICULTY_LABELS,
  type Category,
  type Difficulty,
  type Dish,
} from "@/lib/supabase/types";

interface DishFormProps {
  householdId: string;
  dish?: Dish | null;
  onClose: () => void;
  onSaved: () => void;
}

const SUGGESTED_TAGS = ["healthy", "rapide", "économique", "réconfortant", "léger", "fait-maison"];

export function DishForm({ householdId, dish, onClose, onSaved }: DishFormProps) {
  const isEdit = !!dish;
  const [name, setName] = useState(dish?.name ?? "");
  const [category, setCategory] = useState<Category>(dish?.category ?? "viande");
  const [prepTime, setPrepTime] = useState(dish?.prep_time ?? 30);
  const [difficulty, setDifficulty] = useState<Difficulty>(dish?.difficulty ?? "facile");
  const [tags, setTags] = useState<string[]>(dish?.tags ?? []);
  const [tagInput, setTagInput] = useState("");
  const [ingredients, setIngredients] = useState<string[]>(dish?.ingredients ?? []);
  const [ingredientInput, setIngredientInput] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(dish?.image_url ?? null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function addTag(tag: string) {
    const clean = tag.trim().toLowerCase();
    if (clean && !tags.includes(clean)) setTags([...tags, clean]);
    setTagInput("");
  }

  function addIngredient() {
    const clean = ingredientInput.trim().toLowerCase();
    if (clean && !ingredients.includes(clean)) {
      setIngredients([...ingredients, clean]);
    }
    setIngredientInput("");
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);
    const supabase = createClient();
    const ext = file.name.split(".").pop();
    const path = `${householdId}/${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("dish-images")
      .upload(path, file, { cacheControl: "3600" });

    if (uploadError) {
      setError("Échec de l'upload de l'image : " + uploadError.message);
      setUploading(false);
      return;
    }

    const { data } = supabase.storage.from("dish-images").getPublicUrl(path);
    setImageUrl(data.publicUrl);
    setUploading(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("Le nom du plat est obligatoire.");
      return;
    }

    setSaving(true);
    const supabase = createClient();

    const payload = {
      household_id: householdId,
      name: name.trim(),
      image_url: imageUrl,
      category,
      prep_time: prepTime,
      difficulty,
      tags,
      ingredients,
    };

    const { error } = isEdit
      ? await supabase.from("dishes").update(payload).eq("id", dish!.id)
      : await supabase.from("dishes").insert(payload);

    if (error) {
      setError(error.message);
      setSaving(false);
      return;
    }

    onSaved();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-base-950/70 backdrop-blur-sm sm:items-center">
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-t-3xl border-t border-base-700 bg-base-900 sm:rounded-3xl sm:border">
        <div className="flex items-center justify-between border-b border-base-800 p-5">
          <h2 className="font-display text-lg font-semibold text-cream">
            {isEdit ? "Modifier le plat" : "Nouveau plat"}
          </h2>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-base-400 hover:bg-base-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5">
          <div className="flex flex-col gap-5">
            {/* Image upload */}
            <div>
              <label className="font-data text-xs uppercase tracking-wider text-base-400">
                Photo
              </label>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-1.5 flex h-36 w-full items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-base-700 bg-base-950 hover:border-saffron"
              >
                {uploading ? (
                  <Loader2 className="h-6 w-6 animate-spin text-base-400" />
                ) : imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={imageUrl}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1.5 text-base-500">
                    <Upload className="h-5 w-5" />
                    <span className="text-xs">Ajouter une photo</span>
                  </div>
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageUpload}
              />
            </div>

            <Input
              label="Nom du plat"
              placeholder="Lasagnes maison"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
            />

            {/* Category */}
            <div>
              <label className="font-data text-xs uppercase tracking-wider text-base-400">
                Catégorie
              </label>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {(Object.keys(CATEGORY_LABELS) as Category[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCategory(c)}
                    className={`rounded-lg border px-2 py-2 text-xs font-medium transition-colors ${
                      category === c
                        ? "border-saffron bg-saffron-dim text-saffron"
                        : "border-base-700 bg-base-950 text-base-400"
                    }`}
                  >
                    {CATEGORY_LABELS[c]}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Temps de préparation (min)"
                type="number"
                min={1}
                value={prepTime}
                onChange={(e) => setPrepTime(Number(e.target.value))}
              />
              <div>
                <label className="font-data text-xs uppercase tracking-wider text-base-400">
                  Difficulté
                </label>
                <div className="mt-1.5 flex gap-1.5">
                  {(Object.keys(DIFFICULTY_LABELS) as Difficulty[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDifficulty(d)}
                      className={`flex-1 rounded-lg border px-2 py-3 text-xs font-medium transition-colors ${
                        difficulty === d
                          ? "border-sauge bg-sauge-dim text-sauge"
                          : "border-base-700 bg-base-950 text-base-400"
                      }`}
                    >
                      {DIFFICULTY_LABELS[d]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Tags */}
            <div>
              <label className="font-data text-xs uppercase tracking-wider text-base-400">
                Tags
              </label>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {tags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setTags(tags.filter((t) => t !== tag))}
                    className="flex items-center gap-1 rounded-full bg-paprika-dim px-3 py-1 text-xs text-paprika"
                  >
                    {tag} <X className="h-3 w-3" />
                  </button>
                ))}
              </div>
              <div className="mt-2 flex gap-2">
                <input
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addTag(tagInput);
                    }
                  }}
                  placeholder="Ajouter un tag…"
                  className="flex-1 rounded-lg border border-base-700 bg-base-950 px-3 py-2 text-sm text-cream placeholder:text-base-600 focus:border-saffron focus:outline-none"
                />
                <Button type="button" variant="secondary" size="sm" onClick={() => addTag(tagInput)}>
                  Ajouter
                </Button>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {SUGGESTED_TAGS.filter((t) => !tags.includes(t)).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => addTag(t)}
                    className="rounded-full border border-base-700 px-2.5 py-1 text-xs text-base-500 hover:border-saffron hover:text-saffron"
                  >
                    + {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Ingredients (mode frigo) */}
            <div>
              <label className="font-data text-xs uppercase tracking-wider text-base-400">
                Ingrédients (pour le mode frigo)
              </label>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {ingredients.map((ing) => (
                  <button
                    key={ing}
                    type="button"
                    onClick={() =>
                      setIngredients(ingredients.filter((i) => i !== ing))
                    }
                    className="flex items-center gap-1 rounded-full bg-sauge-dim px-3 py-1 text-xs text-sauge"
                  >
                    {ing} <X className="h-3 w-3" />
                  </button>
                ))}
              </div>
              <div className="mt-2 flex gap-2">
                <input
                  value={ingredientInput}
                  onChange={(e) => setIngredientInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addIngredient();
                    }
                  }}
                  placeholder="ex: poulet, riz, tomates…"
                  className="flex-1 rounded-lg border border-base-700 bg-base-950 px-3 py-2 text-sm text-cream placeholder:text-base-600 focus:border-saffron focus:outline-none"
                />
                <Button type="button" variant="secondary" size="sm" onClick={addIngredient}>
                  Ajouter
                </Button>
              </div>
            </div>

            {error && <p className="text-sm text-paprika">{error}</p>}
          </div>
        </form>

        <div className="flex gap-3 border-t border-base-800 p-5">
          <Button variant="ghost" onClick={onClose} className="flex-1">
            Annuler
          </Button>
          <Button onClick={handleSubmit} loading={saving} className="flex-1">
            {isEdit ? "Enregistrer" : "Ajouter le plat"}
          </Button>
        </div>
      </div>
    </div>
  );
}
