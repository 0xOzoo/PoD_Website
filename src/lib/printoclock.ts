import "server-only";
import crypto from "node:crypto";
import { PRODUCTS } from "@/lib/products";
import type { PosterFormat } from "@/types";

/**
 * Client d'intégration Printoclock (https://www.printoclock.com/print-api).
 *
 * ⚠️ La documentation technique de l'API Printoclock n'est pas publique :
 * ce module encapsule TOUTE l'intégration derrière deux fonctions
 * (`submitPrintOrder`, `verifyPrintoclockWebhook`) afin que l'adaptation au
 * contrat réel (endpoints, noms de champs) se fasse uniquement ici, une fois
 * les identifiants API et la documentation obtenus auprès de Printoclock.
 *
 * Hypothèses actuelles (classiques pour une print API) :
 *  - Authentification par en-tête `Authorization: Bearer <API_KEY>`
 *  - POST {BASE}/orders pour créer une commande avec fichiers via URL
 *  - Webhook signé HMAC-SHA256 dans l'en-tête `x-printoclock-signature`
 */

const BASE_URL = process.env.PRINTOCLOCK_API_URL ?? "https://api.printoclock.com/v1";

export interface ShippingAddress {
  name: string;
  line1: string;
  line2?: string;
  postalCode: string;
  city: string;
  country: string;
  phone?: string;
  email: string;
}

export interface PrintOrderItem {
  format: PosterFormat;
  quantity: number;
  /** URL (signée) du fichier d'impression haute définition. */
  fileUrl: string;
}

export interface PrintOrderResult {
  /** Identifiant de commande côté Printoclock. */
  printoclockOrderId: string;
  raw: unknown;
}

/**
 * Soumet une commande d'impression + livraison à Printoclock.
 * @param reference Référence interne (order_number) — renvoyée dans les webhooks.
 */
export async function submitPrintOrder(params: {
  reference: string;
  items: PrintOrderItem[];
  shipping: ShippingAddress;
}): Promise<PrintOrderResult> {
  const apiKey = process.env.PRINTOCLOCK_API_KEY;
  if (!apiKey) {
    throw new Error("PRINTOCLOCK_API_KEY manquante — impossible d'envoyer la commande à l'imprimeur.");
  }

  const payload = {
    external_reference: params.reference,
    // URL de notification : Printoclock y POSTe les changements de statut + tracking
    webhook_url: `${process.env.NEXT_PUBLIC_SITE_URL}/api/webhooks/printoclock`,
    items: params.items.map((item) => {
      const product = PRODUCTS[item.format];
      return {
        product: product.printoclockProductId,
        width_mm: product.widthMm,
        height_mm: product.heightMm,
        quantity: item.quantity,
        // Poster papier photo, sans encadrement (optimisation coûts de livraison)
        finish: "poster_paper",
        file_url: item.fileUrl,
      };
    }),
    shipping_address: {
      name: params.shipping.name,
      address_line_1: params.shipping.line1,
      address_line_2: params.shipping.line2 ?? "",
      zip_code: params.shipping.postalCode,
      city: params.shipping.city,
      country: params.shipping.country,
      phone: params.shipping.phone ?? "",
      email: params.shipping.email,
    },
  };

  const res = await fetch(`${BASE_URL}/orders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Printoclock a refusé la commande (${res.status}): ${body}`);
  }

  const data = (await res.json()) as { id?: string; order_id?: string };
  const printoclockOrderId = String(data.id ?? data.order_id ?? "");
  if (!printoclockOrderId) {
    throw new Error("Réponse Printoclock sans identifiant de commande.");
  }

  return { printoclockOrderId, raw: data };
}

/**
 * Vérifie la signature HMAC d'un webhook Printoclock entrant.
 * @returns true si la signature est valide (ou si aucun secret n'est configuré en dev).
 */
export function verifyPrintoclockWebhook(rawBody: string, signature: string | null): boolean {
  const secret = process.env.PRINTOCLOCK_WEBHOOK_SECRET;
  if (!secret) {
    console.warn("[printoclock] PRINTOCLOCK_WEBHOOK_SECRET non configuré — webhook accepté sans vérification (dev uniquement).");
    return true;
  }
  if (!signature) return false;

  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  } catch {
    return false;
  }
}
