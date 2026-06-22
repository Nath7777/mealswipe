"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAppStore } from "@/lib/store/app-store";
import { Home, Users } from "lucide-react";

type Mode = "choose" | "create" | "join";

export default function OnboardingPage() {
  const router = useRouter();
  const setActiveHousehold = useAppStore((s) => s.setActiveHousehold);
  const [mode, setMode] = useState<Mode>("choose");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const supabase = createClient();

    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      setError("Session expirée, reconnecte-toi.");
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("households")
      .insert({ name, created_by: userData.user.id })
      .select()
      .single();

    if (error || !data) {
      setError(error?.message ?? "Impossible de créer le foyer.");
      setLoading(false);
      return;
    }

    setActiveHousehold(data);
    router.push("/swipe");
    router.refresh();
  }

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const supabase = createClient();

    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      setError("Session expirée, reconnecte-toi.");
      setLoading(false);
      return;
    }

    const { data: household, error: findError } = await supabase
      .from("households")
      .select("*")
      .eq("invite_code", code.trim().toLowerCase())
      .single();

    if (findError || !household) {
      setError("Code d'invitation introuvable. Vérifie auprès de ta famille.");
      setLoading(false);
      return;
    }

    const { error: joinError } = await supabase
      .from("household_members")
      .insert({ household_id: household.id, user_id: userData.user.id });

    if (joinError && !joinError.message.includes("duplicate")) {
      setError(joinError.message);
      setLoading(false);
      return;
    }

    setActiveHousehold(household);
    router.push("/swipe");
    router.refresh();
  }

  if (mode === "choose") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-6">
        <div className="w-full max-w-sm text-center">
          <h1 className="font-display text-2xl font-semibold mb-2">
            Bienvenue !
          </h1>
          <p className="text-sm text-base-400 mb-8">
            Pour commencer, crée un foyer ou rejoins celui de ta famille.
          </p>

          <div className="flex flex-col gap-3">
            <button
              onClick={() => setMode("create")}
              className="flex items-center gap-4 rounded-2xl border border-base-700 bg-base-900 p-5 text-left transition-colors hover:border-saffron"
            >
              <div className="rounded-xl bg-saffron-dim p-2.5">
                <Home className="h-5 w-5 text-saffron" />
              </div>
              <div>
                <p className="font-medium text-cream">Créer un foyer</p>
                <p className="text-xs text-base-400">
                  Tu es le premier de ta famille sur l&apos;appli
                </p>
              </div>
            </button>

            <button
              onClick={() => setMode("join")}
              className="flex items-center gap-4 rounded-2xl border border-base-700 bg-base-900 p-5 text-left transition-colors hover:border-sauge"
            >
              <div className="rounded-xl bg-sauge-dim p-2.5">
                <Users className="h-5 w-5 text-sauge" />
              </div>
              <div>
                <p className="font-medium text-cream">Rejoindre un foyer</p>
                <p className="text-xs text-base-400">
                  Quelqu&apos;un t&apos;a donné un code d&apos;invitation
                </p>
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (mode === "create") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <h1 className="font-display text-2xl font-semibold mb-2">
            Nom du foyer
          </h1>
          <p className="text-sm text-base-400 mb-6">
            Par exemple « Famille Dupont » ou « Appart 4B ».
          </p>
          <form onSubmit={handleCreate} className="flex flex-col gap-4">
            <Input
              label="Nom"
              placeholder="Famille Dupont"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
            />
            {error && <p className="text-sm text-paprika">{error}</p>}
            <Button type="submit" size="lg" loading={loading}>
              Créer le foyer
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setMode("choose")}
            >
              Retour
            </Button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <h1 className="font-display text-2xl font-semibold mb-2">
          Code d&apos;invitation
        </h1>
        <p className="text-sm text-base-400 mb-6">
          Demande le code à un membre déjà présent dans le foyer
          (Réglages → Inviter).
        </p>
        <form onSubmit={handleJoin} className="flex flex-col gap-4">
          <Input
            label="Code"
            placeholder="ex: a1b2c3d4"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
            autoFocus
            className="font-data uppercase"
          />
          {error && <p className="text-sm text-paprika">{error}</p>}
          <Button type="submit" size="lg" loading={loading}>
            Rejoindre
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setMode("choose")}
          >
            Retour
          </Button>
        </form>
      </div>
    </div>
  );
}
