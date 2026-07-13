"use client";

import { useCallback, useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { useEditorStore } from "@/lib/store/editor-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { THEMES, POSTER_FONTS, TEXT_COLORS, ACCENT_COLORS } from "@/lib/poster/themes";
import type { PosterTheme } from "@/types";
import type { AiPosterContent } from "@/lib/anthropic";
import { cn } from "@/lib/utils";

/**
 * Étape 3 — Choix du thème + génération IA + personnalisation des textes,
 * polices et couleurs.
 *
 * Automatisation IA : dès que marque + modèle sont saisis, un appel à
 * l'API Anthropic (Claude Haiku) pré-remplit fiche technique / histoire /
 * stats. Tous les champs restent librement modifiables.
 */
export function StepTheme() {
  const { design, patchDesign, patchTexts, setStep, aiLoading, setAiLoading, aiGeneratedFor, setAiGeneratedFor } =
    useEditorStore();
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  const runAi = useCallback(
    async (force = false) => {
      const make = design.make.trim();
      const model = design.model.trim();
      if (!make || !model) return;
      const key = `${make}|${model}|${design.theme}`;
      if (!force && aiGeneratedFor === key) return;

      setAiLoading(true);
      setAiNotice(null);
      try {
        const res = await fetch("/api/ai/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ make, model, year: design.year, theme: design.theme }),
        });
        const data = (await res.json()) as AiPosterContent;
        setAiGeneratedFor(key);
        if (!data.known) {
          setAiNotice(
            "Véhicule non identifié avec certitude — les champs restent vides, à vous de jouer !"
          );
          return;
        }
        patchTexts({
          title: data.title || `${make} ${model}`,
          subtitle: data.subtitle,
          body: data.body,
          specs: data.specs.length ? data.specs : design.texts.specs,
          stats: data.stats.length ? data.stats : design.texts.stats,
        });
        setAiNotice("Contenus générés — modifiez-les librement ci-dessous.");
      } catch {
        setAiNotice("Génération IA indisponible pour le moment.");
      } finally {
        setAiLoading(false);
      }
    },
    [design, aiGeneratedFor, patchTexts, setAiGeneratedFor, setAiLoading]
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Thème & textes</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Renseignez votre voiture : l&apos;IA pré-remplit les textes, vous gardez la main sur tout.
        </p>
      </div>

      {/* --- Choix du thème --- */}
      <div className="grid gap-2 sm:grid-cols-3">
        {(Object.keys(THEMES) as PosterTheme[]).map((theme) => (
          <button
            key={theme}
            onClick={() => patchDesign({ theme })}
            className={cn(
              "rounded-md border p-3 text-left transition",
              design.theme === theme
                ? "border-primary bg-primary/10"
                : "border-border hover:border-primary/50"
            )}
          >
            <p className="text-sm font-semibold">{THEMES[theme].label}</p>
            <p className="mt-1 text-xs text-muted-foreground">{THEMES[theme].description}</p>
          </button>
        ))}
      </div>

      {/* --- Véhicule + génération IA --- */}
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="make">Marque</Label>
            <Input
              id="make"
              placeholder="Porsche"
              value={design.make}
              onChange={(e) => patchDesign({ make: e.target.value })}
              onBlur={() => runAi()}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="model">Modèle</Label>
            <Input
              id="model"
              placeholder="911 GT3 RS"
              value={design.model}
              onChange={(e) => patchDesign({ model: e.target.value })}
              onBlur={() => runAi()}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="year">Année</Label>
            <Input
              id="year"
              placeholder="2023"
              value={design.year}
              onChange={(e) => patchDesign({ year: e.target.value })}
            />
          </div>
        </div>
        <Button
          variant="secondary"
          size="sm"
          className="mt-3 w-full"
          disabled={aiLoading || !design.make.trim() || !design.model.trim()}
          onClick={() => runAi(true)}
        >
          {aiLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4 text-primary" />
          )}
          {aiLoading ? "Génération en cours…" : "Générer les textes avec l'IA"}
        </Button>
        {aiNotice && <p className="mt-2 text-xs text-muted-foreground">{aiNotice}</p>}
      </div>

      {/* --- Textes --- */}
      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="title">Titre</Label>
          <Input
            id="title"
            placeholder="PORSCHE 911 GT3 RS"
            value={design.texts.title}
            onChange={(e) => patchTexts({ title: e.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="subtitle">Sous-titre</Label>
          <Input
            id="subtitle"
            placeholder="992 — Flat-6 atmosphérique"
            value={design.texts.subtitle}
            onChange={(e) => patchTexts({ subtitle: e.target.value })}
          />
        </div>

        {design.theme === "heritage" && (
          <div className="space-y-1.5">
            <Label htmlFor="body">Histoire du modèle</Label>
            <Textarea
              id="body"
              rows={5}
              placeholder="Née sur les circuits, la 911 GT3 RS incarne…"
              value={design.texts.body}
              onChange={(e) => patchTexts({ body: e.target.value })}
            />
          </div>
        )}

        {design.theme === "spec_sheet" && (
          <div className="space-y-2">
            <Label>Fiche technique</Label>
            {design.texts.specs.map((spec, i) => (
              <div key={i} className="grid grid-cols-[1fr_1.4fr] gap-2">
                <Input
                  value={spec.label}
                  placeholder="Moteur"
                  onChange={(e) => {
                    const specs = [...design.texts.specs];
                    specs[i] = { ...specs[i], label: e.target.value };
                    patchTexts({ specs });
                  }}
                />
                <Input
                  value={spec.value}
                  placeholder="Flat-6 4.0L"
                  onChange={(e) => {
                    const specs = [...design.texts.specs];
                    specs[i] = { ...specs[i], value: e.target.value };
                    patchTexts({ specs });
                  }}
                />
              </div>
            ))}
          </div>
        )}

        {design.theme === "collector_card" && (
          <div className="space-y-2">
            <Label>Statistiques (0-100)</Label>
            {design.texts.stats.map((stat, i) => (
              <div key={i} className="flex items-center gap-3">
                <Input
                  className="w-40"
                  value={stat.label}
                  onChange={(e) => {
                    const stats = [...design.texts.stats];
                    stats[i] = { ...stats[i], label: e.target.value };
                    patchTexts({ stats });
                  }}
                />
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={stat.value}
                  onChange={(e) => {
                    const stats = [...design.texts.stats];
                    stats[i] = { ...stats[i], value: Number(e.target.value) };
                    patchTexts({ stats });
                  }}
                  className="flex-1 accent-[hsl(var(--primary))]"
                />
                <span className="w-8 text-right text-sm tabular-nums text-muted-foreground">
                  {stat.value}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* --- Police & couleurs --- */}
      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="font">Police</Label>
          <select
            id="font"
            value={design.fontFamily}
            onChange={(e) => patchDesign({ fontFamily: e.target.value })}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            {POSTER_FONTS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <div className="space-y-1.5">
            <Label>Couleur du texte</Label>
            <div className="flex gap-2">
              {TEXT_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => patchDesign({ textColor: c })}
                  className={cn(
                    "h-7 w-7 rounded-full border-2 transition",
                    design.textColor === c ? "border-primary scale-110" : "border-border"
                  )}
                  style={{ backgroundColor: c }}
                  aria-label={`Texte ${c}`}
                />
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Couleur d&apos;accent</Label>
            <div className="flex gap-2">
              {ACCENT_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => patchDesign({ accentColor: c })}
                  className={cn(
                    "h-7 w-7 rounded-full border-2 transition",
                    design.accentColor === c ? "border-primary scale-110" : "border-border"
                  )}
                  style={{ backgroundColor: c }}
                  aria-label={`Accent ${c}`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex gap-3">
        <Button variant="outline" onClick={() => setStep(2)}>
          Retour
        </Button>
        <Button className="flex-1" onClick={() => setStep(4)}>
          Continuer — aperçu final
        </Button>
      </div>
    </div>
  );
}
