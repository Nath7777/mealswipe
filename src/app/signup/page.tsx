"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChefHat } from "lucide-react";

export default function SignupPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: displayName },
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    setLoading(false);

    // Si la confirmation email est désactivée côté Supabase, une session
    // existe déjà : direction l'onboarding pour créer/rejoindre un foyer.
    if (data.session) {
      router.push("/onboarding");
      router.refresh();
    } else {
      setDone(true);
    }
  }

  if (done) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
        <div className="rounded-2xl bg-sauge-dim p-3 mb-4">
          <ChefHat className="h-7 w-7 text-sauge" />
        </div>
        <h1 className="font-display text-xl font-semibold mb-2">
          Vérifie tes emails
        </h1>
        <p className="max-w-sm text-sm text-base-400">
          On t&apos;a envoyé un lien de confirmation à {email}. Clique-le
          pour activer ton compte, puis reviens te connecter.
        </p>
        <Link href="/login" className="mt-6 text-saffron hover:underline">
          Retour à la connexion
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <div className="rounded-2xl bg-paprika-dim p-3">
            <ChefHat className="h-7 w-7 text-paprika" />
          </div>
          <h1 className="font-display text-2xl font-semibold">
            Créer un compte
          </h1>
          <p className="text-sm text-base-400">
            Rejoins ta famille sur MealSwipe.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            id="displayName"
            type="text"
            label="Ton prénom"
            placeholder="Marie"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
            autoComplete="given-name"
          />
          <Input
            id="email"
            type="email"
            label="Email"
            placeholder="toi@exemple.fr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
          <Input
            id="password"
            type="password"
            label="Mot de passe"
            placeholder="6 caractères minimum"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="new-password"
          />
          {error && <p className="text-sm text-paprika">{error}</p>}
          <Button type="submit" size="lg" loading={loading} className="mt-2">
            Créer mon compte
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-base-400">
          Déjà un compte ?{" "}
          <Link href="/login" className="text-saffron hover:underline">
            Connecte-toi
          </Link>
        </p>
      </div>
    </div>
  );
}
