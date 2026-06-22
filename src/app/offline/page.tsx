import { WifiOff } from "lucide-react";

export default function OfflinePage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <WifiOff className="h-12 w-12 text-base-400" />
      <h1 className="font-display text-2xl font-semibold text-cream">
        Pas de réseau
      </h1>
      <p className="max-w-sm text-base-400">
        Cette page n&apos;a pas encore été visitée hors ligne. Tes swipes
        déjà faits sont en sécurité et se synchroniseront au retour du
        réseau.
      </p>
    </div>
  );
}
