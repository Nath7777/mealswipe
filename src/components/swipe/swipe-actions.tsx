"use client";

import { X, ArrowUp, Heart, Check } from "lucide-react";

interface SwipeActionsProps {
  onNo: () => void;
  onMaybe: () => void;
  onYes: () => void;
  onFavorite: () => void;
  disabled?: boolean;
}

export function SwipeActions({
  onNo,
  onMaybe,
  onYes,
  onFavorite,
  disabled,
}: SwipeActionsProps) {
  return (
    <div className="flex items-center justify-center gap-4 py-2">
      <button
        onClick={onNo}
        disabled={disabled}
        aria-label="Je ne veux pas"
        className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-paprika-dim bg-base-900 text-paprika transition-transform active:scale-90 disabled:opacity-40"
      >
        <X className="h-6 w-6" />
      </button>
      <button
        onClick={onMaybe}
        disabled={disabled}
        aria-label="Pourquoi pas"
        className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-saffron-dim bg-base-900 text-saffron transition-transform active:scale-90 disabled:opacity-40"
      >
        <ArrowUp className="h-5 w-5" />
      </button>
      <button
        onClick={onFavorite}
        disabled={disabled}
        aria-label="Ajouter aux favoris"
        className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-base-700 bg-base-900 text-base-200 transition-transform active:scale-90 disabled:opacity-40"
      >
        <Heart className="h-5 w-5" />
      </button>
      <button
        onClick={onYes}
        disabled={disabled}
        aria-label="J'aime"
        className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-sauge-dim bg-base-900 text-sauge transition-transform active:scale-90 disabled:opacity-40"
      >
        <Check className="h-6 w-6" />
      </button>
    </div>
  );
}
