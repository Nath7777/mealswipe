"use client";

import { useState } from "react";
import { ChevronDown, Check, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/lib/store/app-store";

export function HouseholdSwitcher() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const households = useAppStore((s) => s.households);
  const activeHousehold = useAppStore((s) => s.activeHousehold);
  const setActiveHousehold = useAppStore((s) => s.setActiveHousehold);

  if (!activeHousehold) return null;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-cream hover:bg-base-800"
      >
        <span className="truncate max-w-[140px]">{activeHousehold.name}</span>
        {households.length > 1 && (
          <ChevronDown className="h-3.5 w-3.5 text-base-400" />
        )}
      </button>

      {open && households.length > 1 && (
        <>
          <div
            className="fixed inset-0 z-30"
            onClick={() => setOpen(false)}
          />
          <div className="absolute left-0 top-full z-40 mt-2 w-56 rounded-xl border border-base-700 bg-base-900 p-1.5 shadow-xl">
            {households.map((h) => (
              <button
                key={h.id}
                onClick={() => {
                  setActiveHousehold(h);
                  setOpen(false);
                  router.refresh();
                }}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm hover:bg-base-800"
              >
                <span className="truncate text-cream">{h.name}</span>
                {h.id === activeHousehold.id && (
                  <Check className="h-4 w-4 text-saffron" />
                )}
              </button>
            ))}
            <div className="my-1 h-px bg-base-700" />
            <button
              onClick={() => {
                setOpen(false);
                router.push("/settings");
              }}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-base-400 hover:bg-base-800"
            >
              <Plus className="h-4 w-4" />
              Gérer les foyers
            </button>
          </div>
        </>
      )}
    </div>
  );
}
