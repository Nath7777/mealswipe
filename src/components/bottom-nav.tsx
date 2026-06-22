"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, CalendarDays, Settings, ChefHat } from "lucide-react";

const SWIPE_ICON = (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M3 12h18M14 6l6 6-6 6" />
  </svg>
);

const items = [
  { href: "/swipe", label: "Swipe", icon: SWIPE_ICON },
  { href: "/favorites", label: "Favoris", icon: <Heart className="h-[22px] w-[22px]" /> },
  { href: "/menu", label: "Menu", icon: <CalendarDays className="h-[22px] w-[22px]" /> },
  { href: "/admin", label: "Plats", icon: <ChefHat className="h-[22px] w-[22px]" /> },
  { href: "/settings", label: "Réglages", icon: <Settings className="h-[22px] w-[22px]" /> },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="sticky bottom-0 z-20 border-t border-base-800 bg-base-950/95 backdrop-blur-sm pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-md items-stretch justify-between px-2">
        {items.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-1 flex-col items-center gap-1 py-2.5 transition-colors ${
                active ? "text-saffron" : "text-base-400"
              }`}
            >
              {item.icon}
              <span className="font-data text-[10px] uppercase tracking-wide">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
