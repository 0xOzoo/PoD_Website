"use client";

import { useRef } from "react";
import { useEditorStore } from "@/lib/store/editor-store";
import { PosterCanvas, type PosterCanvasHandle } from "@/components/editor/poster-canvas";
import { StepUpload } from "@/components/editor/step-upload";
import { StepBackdrop } from "@/components/editor/step-backdrop";
import { StepTheme } from "@/components/editor/step-theme";
import { StepReview } from "@/components/editor/step-review";
import { cn } from "@/lib/utils";

/**
 * Orchestrateur de l'éditeur : aperçu live à gauche, étapes à droite.
 * 4 étapes : Upload → Décor → Thème & textes → Format & panier.
 */

const STEPS = [
  { n: 1, label: "Photo" },
  { n: 2, label: "Décor" },
  { n: 3, label: "Style" },
  { n: 4, label: "Commande" },
] as const;

export function EditorShell() {
  const { step, setStep, design } = useEditorStore();
  const canvasRef = useRef<PosterCanvasHandle>(null);

  return (
    <div className="container py-8">
      {/* Barre de progression */}
      <ol className="mb-8 flex items-center justify-center gap-2 sm:gap-4">
        {STEPS.map((s, i) => {
          const reachable = s.n <= step || (s.n === 2 && !!design.cutoutUrl);
          return (
            <li key={s.n} className="flex items-center gap-2 sm:gap-4">
              <button
                onClick={() => reachable && setStep(s.n)}
                disabled={!reachable}
                className={cn(
                  "flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition sm:text-sm",
                  step === s.n
                    ? "bg-primary text-primary-foreground"
                    : reachable
                      ? "bg-secondary text-secondary-foreground hover:bg-secondary/70"
                      : "bg-secondary/40 text-muted-foreground"
                )}
              >
                <span className="tabular-nums">{s.n}</span>
                <span className="hidden sm:inline">{s.label}</span>
              </button>
              {i < STEPS.length - 1 && <span className="h-px w-4 bg-border sm:w-8" />}
            </li>
          );
        })}
      </ol>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)]">
        {/* Aperçu live (watermark incrusté dans les pixels) */}
        <div className="order-2 lg:order-1">
          <div className="sticky top-24 mx-auto max-w-md">
            <div className="overflow-hidden rounded-lg border border-border shadow-2xl shadow-black/50">
              <PosterCanvas ref={canvasRef} design={design} interactive={step >= 2} />
            </div>
            <p className="mt-3 text-center text-xs text-muted-foreground">
              Aperçu protégé par filigrane — l&apos;impression finale est livrée sans filigrane.
              {step >= 2 && design.cutoutUrl ? " Glissez la voiture pour la repositionner." : ""}
            </p>
          </div>
        </div>

        {/* Étape courante */}
        <div className="order-1 lg:order-2">
          {step === 1 && <StepUpload />}
          {step === 2 && <StepBackdrop />}
          {step === 3 && <StepTheme />}
          {step === 4 && <StepReview canvasRef={canvasRef} />}
        </div>
      </div>
    </div>
  );
}
