import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { PRODUCTS, SHIPPING_PRICE, CURRENCY } from "@/lib/products";

/**
 * POST /api/checkout/stripe
 * Crée une session Stripe Checkout (paiement invité, adresse de livraison
 * collectée par Stripe). Les prix sont recalculés côté serveur.
 */

const BodySchema = z.object({
  items: z
    .array(
      z.object({
        designId: z.string().uuid(),
        format: z.enum(["A3", "50x70"]),
        quantity: z.number().int().min(1).max(10),
      })
    )
    .min(1)
    .max(8),
});

export async function POST(req: NextRequest) {
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Panier invalide" }, { status: 400 });
  }
  const { items } = parsed.data;

  // Vérifie que chaque design existe réellement en base
  const db = createAdminClient();
  const { data: designs } = await db
    .from("designs")
    .select("id")
    .in("id", items.map((i) => i.designId));
  if (!designs || designs.length !== new Set(items.map((i) => i.designId)).size) {
    return NextResponse.json({ error: "Un design du panier est introuvable." }, { status: 400 });
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const stripe = getStripe();

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    line_items: items.map((item) => ({
      quantity: item.quantity,
      price_data: {
        currency: CURRENCY,
        unit_amount: PRODUCTS[item.format].price,
        product_data: {
          name: PRODUCTS[item.format].label,
          description: "Poster automobile personnalisé — impression premium",
        },
      },
    })),
    shipping_address_collection: {
      allowed_countries: ["FR", "BE", "LU", "CH", "DE", "ES", "IT", "NL", "PT", "GB"],
    },
    shipping_options: [
      {
        shipping_rate_data: {
          type: "fixed_amount",
          display_name: "Livraison suivie (tube renforcé)",
          fixed_amount: { amount: SHIPPING_PRICE, currency: CURRENCY },
          delivery_estimate: {
            minimum: { unit: "business_day", value: 3 },
            maximum: { unit: "business_day", value: 7 },
          },
        },
      },
    ],
    phone_number_collection: { enabled: true },
    // Références des designs — relues par le webhook pour lancer la production.
    metadata: {
      items: JSON.stringify(items.map((i) => ({ d: i.designId, f: i.format, q: i.quantity }))),
    },
    success_url: `${siteUrl}/checkout/success?provider=stripe&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${siteUrl}/cart`,
  });

  return NextResponse.json({ url: session.url });
}
