"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useEditorStore } from "@/lib/store/editor-store";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { Backdrop } from "@/types";

/**
 * Étape 2 — Sélection de la scène (backdrop) parmi les fonds stockés en base,
 * puis ajustement position/taille de la voiture.
 */
export function StepBackdrop() {
  const { design, patchDesign, setStep } = useEditorStore();
  const [backdrops, setBackdrops] = useState<Backdrop[] | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("backdrops")
      .select("*")
      .eq("is_active", true)
      .order("sort_order")
      .then(({ data }) => setBackdrops((data as Backdrop[]) ?? []));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">La scène</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Placez votre voiture dans un décor iconique, puis ajustez sa position directement sur
          l&apos;aperçu (glisser-déposer).
        </p>
      </div>

      {backdrops === null ? (
        <div className="flex justify-center py-10">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : backdrops.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Aucun décor disponible pour le moment (à ajouter depuis l&apos;admin).
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {backdrops.map((b) => (
            <button
              key={b.id}
              onClick={() => patchDesign({ backdropId: b.id, backdropUrl: b.image_url })}
              className={cn(
                "group relative aspect-[4/3] overflow-hidden rounded-md border-2 transition",
                design.backdropId === b.id
                  ? "border-primary ring-1 ring-primary"
                  : "border-transparent hover:border-primary/50"
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={b.thumbnail_url ?? b.image_url}
                alt={b.name}
                className="h-full w-full object-cover transition group-hover:scale-105"
                loading="lazy"
              />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-2 pb-1.5 pt-6 text-left text-xs font-medium text-white">
                {b.name}
              </span>
            </button>
          ))}
        </div>
      )}

      <div className="space-y-2">
        <Label>Taille de la voiture</Label>
        <input
          type="range"
          min={0.2}
          max={1.4}
          step={0.01}
          value={design.placement.scale}
          onChange={(e) =>
            patchDesign({ placement: { ...design.placement, scale: Number(e.target.value) } })
          }
          className="w-full accent-[hsl(var(--primary))]"
        />
      </div>

      <div className="flex gap-3">
        <Button variant="outline" onClick={() => setStep(1)}>
          Retour
        </Button>
        <Button className="flex-1" onClick={() => setStep(3)} disabled={!design.backdropUrl}>
          Continuer — thème & textes
        </Button>
      </div>
    </div>
  );
}
