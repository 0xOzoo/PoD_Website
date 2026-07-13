import type { PosterTheme } from "@/types";

/**
 * Polices premium proposées dans l'éditeur.
 * - `css` : nom de famille utilisé dans le canvas navigateur (chargées via Google Fonts dans le layout).
 * - `file` : fichier TTF correspondant dans `assets/fonts/` pour le rendu HD serveur.
 *   Déposer les .ttf (télécharger depuis Google Fonts) — sinon fallback sans-serif.
 */
export const POSTER_FONTS = [
  { id: "Bebas Neue", label: "Bebas Neue — Racing", css: "'Bebas Neue', sans-serif", file: "BebasNeue-Regular.ttf" },
  { id: "Playfair Display", label: "Playfair Display — Élégance", css: "'Playfair Display', serif", file: "PlayfairDisplay-Bold.ttf" },
  { id: "Oswald", label: "Oswald — Moderne", css: "'Oswald', sans-serif", file: "Oswald-SemiBold.ttf" },
  { id: "Space Grotesk", label: "Space Grotesk — Tech", css: "'Space Grotesk', sans-serif", file: "SpaceGrotesk-Bold.ttf" },
  { id: "Montserrat", label: "Montserrat — Classique", css: "'Montserrat', sans-serif", file: "Montserrat-Bold.ttf" },
] as const;

export const TEXT_COLORS = ["#FFFFFF", "#F5F0E6", "#0A0A0A", "#D4AF37", "#C0C0C8"] as const;
export const ACCENT_COLORS = ["#D4AF37", "#E63946", "#3B82F6", "#22C55E", "#F97316", "#FFFFFF"] as const;

export const THEMES: Record<
  PosterTheme,
  { label: string; description: string }
> = {
  spec_sheet: {
    label: "Fiche Technique",
    description: "Specs du véhicule : moteur, puissance, dimensions — style datasheet premium.",
  },
  heritage: {
    label: "Histoire du Modèle",
    description: "Un texte narratif sur l'héritage et la légende de votre voiture.",
  },
  collector_card: {
    label: "Carte Collection",
    description: "Design type carte de jeu avec statistiques de performance.",
  },
};

/** Design par défaut à l'ouverture de l'éditeur. */
export const DEFAULT_TEXTS = {
  title: "",
  subtitle: "",
  body: "",
  specs: [
    { label: "Moteur", value: "" },
    { label: "Puissance", value: "" },
    { label: "0-100 km/h", value: "" },
    { label: "Vitesse max", value: "" },
    { label: "Transmission", value: "" },
    { label: "Poids", value: "" },
  ],
  stats: [
    { label: "Vitesse", value: 50 },
    { label: "Accélération", value: 50 },
    { label: "Tenue de route", value: 50 },
    { label: "Rareté", value: 50 },
  ],
};
