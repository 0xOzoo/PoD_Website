/**
 * Types partagés de l'application (éditeur, produits, commandes).
 */

/** Formats d'affiche disponibles — alignés sur le catalogue Printoclock (sans encadrement). */
export type PosterFormat = "A3" | "50x70";

/** Les 3 thèmes graphiques de l'éditeur. */
export type PosterTheme = "spec_sheet" | "heritage" | "collector_card";

/** Une ligne de la fiche technique (thème "Fiche Technique"). */
export interface SpecLine {
  label: string;
  value: string;
}

/** Une statistique 0-100 (thème "Carte Collection"). */
export interface StatLine {
  label: string;
  value: number;
}

/** Position/échelle de la voiture détourée sur le fond (coordonnées relatives 0-1). */
export interface CarPlacement {
  x: number;
  y: number;
  scale: number;
}

/** Contenus textuels éditables du poster. */
export interface PosterTexts {
  title: string;
  subtitle: string;
  body: string;
  specs: SpecLine[];
  stats: StatLine[];
}

/**
 * Le design complet d'un poster. Sérialisé en JSONB dans la table `designs`,
 * il sert à la fois à la preview client (watermarkée) et au rendu HD serveur
 * (sans watermark) après paiement.
 */
export interface PosterDesign {
  format: PosterFormat;
  theme: PosterTheme;
  /** URL publique (Supabase Storage) de la photo de voiture détourée. */
  cutoutUrl: string;
  /** Fond sélectionné. */
  backdropId: string | null;
  backdropUrl: string;
  placement: CarPlacement;
  /** Véhicule (utilisé pour la génération IA). */
  make: string;
  model: string;
  year: string;
  texts: PosterTexts;
  /** Police d'affichage (doit exister dans POSTER_FONTS). */
  fontFamily: string;
  textColor: string;
  accentColor: string;
}

export interface Backdrop {
  id: string;
  name: string;
  slug: string;
  category: string;
  image_url: string;
  thumbnail_url: string | null;
  sort_order: number;
  is_active: boolean;
}

export type OrderStatus =
  | "paid"
  | "processing"
  | "sent_to_printer"
  | "in_production"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "error";

export interface CartItem {
  /** Identifiant local du panier. */
  id: string;
  /** Identifiant du design persisté en base. */
  designId: string;
  format: PosterFormat;
  quantity: number;
  /** Prix unitaire en centimes (recalculé côté serveur au checkout — jamais fiable seul). */
  unitPrice: number;
  /** Miniature watermarkée pour l'affichage du panier. */
  previewDataUrl: string;
  label: string;
}
