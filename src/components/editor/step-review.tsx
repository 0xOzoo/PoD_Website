"use client";

import { useState, type RefObject } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShoppingBag } from "lucide-react";
import { useEditorStore } from "@/lib/store/editor-store";
import { useCartStore } from "@/lib/store/cart-store";
import { Button } from "@/components/ui/button";
import { PRODUCTS, formatPrice } from "@/lib/products";
import type { PosterFormat } from "@/types";
import type { PosterCanvasHandle } from "@/components/editor/poster-canvas";
import { cn } from "@/lib/utils";

/**
 * Étape 4 — Choix du format, récapitulatif et ajout au panier.
 * Le design est persisté en base (POST /api/designs) à ce moment-là ;
 * seul l'identifiant + une miniature watermarkée entrent dans le panier.
 */
export function StepReview({ canvasRef }: { canvasRef: RefObject<PosterCanvasHandle> }) {
  const { design, patchDesign, setStep, reset } = useEditorStore();
  const addItem = useCartStore((s) => s.addItem);
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addToCart = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/designs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(design),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Sauvegarde échouée.");

      addItem({
        id: crypto.randomUUID(),
        designId: data.designId,
        format: design.format,
        quantity: 1,
        unitPrice: PRODUCTS[design.format].price,
        previewDataUrl: canvasRef.current?.toThumbnail() ?? "",
        label: `${design.make} ${design.model}`.trim() || "Poster personnalisé",
      });
      reset();
      router.push("/cart");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue.");
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Format & commande</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Vérifiez l&apos;aperçu, choisissez votre format — le fichier final est imprimé en haute
          définition, sans filigrane.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {(Object.keys(PRODUCTS) as PosterFormat[]).map((format) => {
          const p = PRODUCTS[format];
          return (
            <button
              key={format}
              onClick={() => patchDesign({ format })}
              className={cn(
                "rounded-md border p-4 text-left transition",
                design.format === format
                  ? "border-primary bg-primary/10"
                  : "border-border hover:border-primary/50"
              )}
            >
              <p className="text-sm font-semibold">{p.label}</p>
              <p className="mt-1 text-lg font-bold text-primary">{formatPrice(p.price)}</p>
            </button>
          );
        })}
      </div>

      <div className="rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">
        <p>✓ Impression premium sur papier photo 200g</p>
        <p>✓ Fichier final haute définition, sans filigrane</p>
        <p>✓ Expédition suivie sous tube renforcé (3-7 jours)</p>
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}

      <div className="flex gap-3">
        <Button variant="outline" onClick={() => setStep(3)} disabled={saving}>
          Retour
        </Button>
        <Button className="flex-1" size="lg" onClick={addToCart} disabled={saving}>
          {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : <ShoppingBag className="h-5 w-5" />}
          {saving ? "Ajout en cours…" : `Ajouter au panier — ${formatPrice(PRODUCTS[design.format].price)}`}
        </Button>
      </div>
    </div>
  );
}
