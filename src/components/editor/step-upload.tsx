"use client";

import { useCallback, useState } from "react";
import { Loader2, UploadCloud, CheckCircle2, RefreshCw } from "lucide-react";
import { useEditorStore } from "@/lib/store/editor-store";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Étape 1 — Upload de la photo + détourage automatique (Remove.bg).
 */
export function StepUpload() {
  const { design, removingBg, setRemovingBg, patchDesign, setStep } = useEditorStore();
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const processFile = useCallback(
    async (file: File) => {
      setError(null);
      setRemovingBg(true);
      try {
        const formData = new FormData();
        formData.append("image", file);
        const res = await fetch("/api/remove-bg", { method: "POST", body: formData });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Détourage échoué.");
        patchDesign({ cutoutUrl: data.cutoutUrl });
        setStep(2);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Une erreur est survenue.");
      } finally {
        setRemovingBg(false);
      }
    },
    [patchDesign, setRemovingBg, setStep]
  );

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Votre photo</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Choisissez une photo nette de votre voiture, de profil ou en 3/4. L&apos;arrière-plan
          sera supprimé automatiquement.
        </p>
      </div>

      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        className={cn(
          "flex min-h-[260px] cursor-pointer flex-col items-center justify-center gap-4 rounded-lg border-2 border-dashed p-8 text-center transition",
          dragOver ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
        )}
      >
        {removingBg ? (
          <>
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <div>
              <p className="font-medium">Détourage automatique en cours…</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Notre IA isole votre voiture, pixel par pixel.
              </p>
            </div>
          </>
        ) : design.cutoutUrl ? (
          <>
            <CheckCircle2 className="h-10 w-10 text-green-500" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={design.cutoutUrl}
              alt="Voiture détourée"
              className="max-h-40 object-contain drop-shadow-lg"
            />
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <RefreshCw className="h-4 w-4" /> Cliquez pour remplacer la photo
            </p>
          </>
        ) : (
          <>
            <UploadCloud className="h-10 w-10 text-primary" />
            <div>
              <p className="font-medium">Glissez votre photo ici ou cliquez pour parcourir</p>
              <p className="mt-1 text-sm text-muted-foreground">JPG, PNG ou WEBP — 12 Mo max</p>
            </div>
          </>
        )}
        <input
          type="file"
          accept="image/*"
          className="hidden"
          disabled={removingBg}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) processFile(file);
            e.target.value = "";
          }}
        />
      </label>

      {error && <p className="text-sm text-red-400">{error}</p>}

      {design.cutoutUrl && !removingBg && (
        <Button className="w-full" size="lg" onClick={() => setStep(2)}>
          Continuer — choisir le décor
        </Button>
      )}
    </div>
  );
}
