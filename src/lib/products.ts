import type { PosterFormat } from "@/types";

/**
 * Catalogue produit — source de vérité unique pour les prix.
 * Les prix sont TOUJOURS recalculés côté serveur à partir de ce fichier
 * (jamais depuis le panier client) pour empêcher toute manipulation.
 *
 * Dimensions d'impression : pixels du fichier HD envoyé à Printoclock.
 * A3 = 300 DPI ; 50x70 = 220 DPI (bon compromis qualité/poids fichier).
 */
export const PRODUCTS: Record<
  PosterFormat,
  {
    label: string;
    /** Prix TTC en centimes d'euro. */
    price: number;
    /** Dimensions physiques en mm (utilisées pour la commande Printoclock). */
    widthMm: number;
    heightMm: number;
    /** Dimensions du fichier d'impression en pixels. */
    printWidth: number;
    printHeight: number;
    /** Identifiant produit côté Printoclock (à confirmer avec leur catalogue API). */
    printoclockProductId: string;
  }
> = {
  A3: {
    label: "Poster A3 (29,7 × 42 cm)",
    price: 2990,
    widthMm: 297,
    heightMm: 420,
    printWidth: 3508,
    printHeight: 4961,
    printoclockProductId: "poster-a3",
  },
  "50x70": {
    label: "Poster 50 × 70 cm",
    price: 3990,
    widthMm: 500,
    heightMm: 700,
    printWidth: 4331,
    printHeight: 6063,
    printoclockProductId: "poster-50x70",
  },
};

/** Frais de livraison fixes en centimes (tarif tube carton Printoclock). */
export const SHIPPING_PRICE = 590;

export const CURRENCY = "eur";

export function formatPrice(cents: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100);
}

/** Ratio hauteur/largeur d'un format (les deux formats sont portrait). */
export function formatRatio(format: PosterFormat): number {
  const p = PRODUCTS[format];
  return p.printHeight / p.printWidth;
}
