"use client";

import { useState } from "react";
import {
  motion,
  useMotionValue,
  useTransform,
  type PanInfo,
} from "framer-motion";
import { Clock, ChefHat as DifficultyIcon, Heart } from "lucide-react";
import type { Dish } from "@/lib/supabase/types";
import { CATEGORY_LABELS, CATEGORY_EMOJI, DIFFICULTY_LABELS } from "@/lib/supabase/types";

export type SwipeDirection = "left" | "right" | "up";

interface DishCardProps {
  dish: Dish;
  onSwipe: (direction: SwipeDirection) => void;
  onDoubleTap: () => void;
  isFavorite: boolean;
  active: boolean;
  zIndex: number;
}

const SWIPE_THRESHOLD = 100;
const VELOCITY_THRESHOLD = 500;

export function DishCard({
  dish,
  onSwipe,
  onDoubleTap,
  isFavorite,
  active,
  zIndex,
}: DishCardProps) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const [lastTap, setLastTap] = useState(0);
  const [burstHeart, setBurstHeart] = useState(false);

  const rotate = useTransform(x, [-200, 0, 200], [-12, 0, 12]);

  const likeOpacity = useTransform(x, [20, 120], [0, 1]);
  const nopeOpacity = useTransform(x, [-120, -20], [1, 0]);
  const maybeOpacity = useTransform(y, [-120, -20], [1, 0]);

  function handleDragEnd(_: unknown, info: PanInfo) {
    const { offset, velocity } = info;

    if (
      offset.y < -SWIPE_THRESHOLD ||
      velocity.y < -VELOCITY_THRESHOLD
    ) {
      if (Math.abs(offset.y) > Math.abs(offset.x)) {
        onSwipe("up");
        return;
      }
    }
    if (offset.x > SWIPE_THRESHOLD || velocity.x > VELOCITY_THRESHOLD) {
      onSwipe("right");
      return;
    }
    if (offset.x < -SWIPE_THRESHOLD || velocity.x < -VELOCITY_THRESHOLD) {
      onSwipe("left");
      return;
    }
  }

  function handleTap() {
    const now = Date.now();
    if (now - lastTap < 300) {
      onDoubleTap();
      setBurstHeart(true);
      setTimeout(() => setBurstHeart(false), 700);
    }
    setLastTap(now);
  }

  return (
    <motion.div
      className="absolute inset-0 origin-bottom touch-none select-none"
      style={{ x, y, rotate, zIndex }}
      drag={active}
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      dragElastic={1}
      onDragEnd={active ? handleDragEnd : undefined}
      onTap={handleTap}
      animate={
        active
          ? { scale: 1, opacity: 1 }
          : { scale: 0.95, opacity: 0.6 }
      }
      initial={{ scale: 0.95, opacity: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
    >
      <div className="relative h-full w-full overflow-hidden rounded-3xl border border-base-700 bg-base-900 shadow-2xl">
        {/* Image */}
        <div className="relative h-3/5 w-full bg-base-800">
          {dish.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={dish.image_url}
              alt={dish.name}
              className="h-full w-full object-cover"
              draggable={false}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-6xl">
              {CATEGORY_EMOJI[dish.category]}
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-base-900 via-transparent to-transparent" />

          {/* Overlays de feedback */}
          <motion.div
            style={{ opacity: likeOpacity }}
            className="absolute left-5 top-5 rotate-[-12deg] rounded-lg border-4 border-sauge px-3 py-1"
          >
            <span className="font-display text-2xl font-bold text-sauge">
              J&apos;AIME
            </span>
          </motion.div>
          <motion.div
            style={{ opacity: nopeOpacity }}
            className="absolute right-5 top-5 rotate-[12deg] rounded-lg border-4 border-paprika px-3 py-1"
          >
            <span className="font-display text-2xl font-bold text-paprika">
              NON
            </span>
          </motion.div>
          <motion.div
            style={{ opacity: maybeOpacity }}
            className="absolute left-1/2 top-5 -translate-x-1/2 rounded-lg border-4 border-saffron px-3 py-1"
          >
            <span className="font-display text-2xl font-bold text-saffron">
              POURQUOI PAS
            </span>
          </motion.div>

          {burstHeart && (
            <motion.div
              initial={{ scale: 0, opacity: 1 }}
              animate={{ scale: 1.4, opacity: 0 }}
              transition={{ duration: 0.7 }}
              className="absolute inset-0 flex items-center justify-center"
            >
              <Heart className="h-24 w-24 fill-paprika text-paprika" />
            </motion.div>
          )}

          {isFavorite && (
            <div className="absolute right-4 top-4 rounded-full bg-base-950/70 p-2">
              <Heart className="h-4 w-4 fill-paprika text-paprika" />
            </div>
          )}
        </div>

        {/* Infos */}
        <div className="flex h-2/5 flex-col gap-3 p-5">
          <div>
            <span className="font-data text-xs uppercase tracking-wider text-saffron">
              {CATEGORY_EMOJI[dish.category]} {CATEGORY_LABELS[dish.category]}
            </span>
            <h2 className="font-display text-2xl font-semibold text-cream leading-tight">
              {dish.name}
            </h2>
          </div>

          <div className="flex items-center gap-4 font-data text-xs text-base-400">
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              {dish.prep_time} min
            </span>
            <span className="flex items-center gap-1.5">
              <DifficultyIcon className="h-3.5 w-3.5" />
              {DIFFICULTY_LABELS[dish.difficulty]}
            </span>
          </div>

          {dish.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {dish.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-base-800 px-2.5 py-1 font-data text-[10px] uppercase tracking-wide text-base-200"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
