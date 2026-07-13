"use client";

import { create } from "zustand";
import type { PosterDesign, PosterTexts } from "@/types";
import { DEFAULT_TEXTS, POSTER_FONTS } from "@/lib/poster/themes";

/**
 * État global de l'éditeur (Zustand) — pilote les 4 étapes :
 * 1. Upload & détourage  2. Fond  3. Thème & textes  4. Aperçu & panier
 */

export type EditorStep = 1 | 2 | 3 | 4;

interface EditorState {
  step: EditorStep;
  design: PosterDesign;
  /** true pendant l'appel Remove.bg */
  removingBg: boolean;
  /** true pendant l'appel Claude */
  aiLoading: boolean;
  /** L'IA a-t-elle déjà été appelée pour ce make/model ? */
  aiGeneratedFor: string | null;

  setStep: (step: EditorStep) => void;
  patchDesign: (patch: Partial<PosterDesign>) => void;
  patchTexts: (patch: Partial<PosterTexts>) => void;
  setRemovingBg: (v: boolean) => void;
  setAiLoading: (v: boolean) => void;
  setAiGeneratedFor: (key: string | null) => void;
  reset: () => void;
}

const initialDesign = (): PosterDesign => ({
  format: "A3",
  theme: "spec_sheet",
  cutoutUrl: "",
  backdropId: null,
  backdropUrl: "",
  placement: { x: 0.5, y: 0.62, scale: 0.82 },
  make: "",
  model: "",
  year: "",
  texts: structuredClone(DEFAULT_TEXTS),
  fontFamily: POSTER_FONTS[0].id,
  textColor: "#FFFFFF",
  accentColor: "#D4AF37",
});

export const useEditorStore = create<EditorState>((set) => ({
  step: 1,
  design: initialDesign(),
  removingBg: false,
  aiLoading: false,
  aiGeneratedFor: null,

  setStep: (step) => set({ step }),
  patchDesign: (patch) => set((s) => ({ design: { ...s.design, ...patch } })),
  patchTexts: (patch) =>
    set((s) => ({ design: { ...s.design, texts: { ...s.design.texts, ...patch } } })),
  setRemovingBg: (v) => set({ removingBg: v }),
  setAiLoading: (v) => set({ aiLoading: v }),
  setAiGeneratedFor: (key) => set({ aiGeneratedFor: key }),
  reset: () => set({ step: 1, design: initialDesign(), aiGeneratedFor: null }),
}));
