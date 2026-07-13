import "server-only";
import Stripe from "stripe";

let cached: Stripe | null = null;

/** Client Stripe (paiement par carte / Apple Pay / Google Pay via Checkout). */
export function getStripe(): Stripe {
  if (!cached) {
    cached = new Stripe(process.env.STRIPE_SECRET_KEY!, {
      apiVersion: "2025-02-24.acacia",
      appInfo: { name: "pod-car-posters" },
    });
  }
  return cached;
}
