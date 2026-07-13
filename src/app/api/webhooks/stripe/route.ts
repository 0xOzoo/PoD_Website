import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { createPaidOrder, fulfillOrder, type CheckoutItemRef } from "@/lib/orders";
import type { PosterFormat } from "@/types";

export const maxDuration = 300;

/**
 * POST /api/webhooks/stripe
 * Écoute `checkout.session.completed` : dès qu'un paiement est validé,
 * la commande est créée puis le pipeline de production démarre
 * (rendu HD sans watermark → envoi automatique à Printoclock → email).
 */

export async function POST(req: NextRequest) {
  const stripe = getStripe();
  const signature = req.headers.get("stripe-signature");
  const rawBody = await req.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      rawBody,
      signature ?? "",
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    console.error("[stripe-webhook] signature invalide:", err);
    return NextResponse.json({ error: "Signature invalide" }, { status: 400 });
  }

  if (event.type !== "checkout.session.completed") {
    return NextResponse.json({ received: true });
  }

  const session = event.data.object as Stripe.Checkout.Session;
  if (session.payment_status !== "paid") {
    return NextResponse.json({ received: true });
  }

  // Reconstitue les lignes du panier depuis les metadata
  let items: CheckoutItemRef[];
  try {
    const compact = JSON.parse(session.metadata?.items ?? "[]") as {
      d: string;
      f: PosterFormat;
      q: number;
    }[];
    items = compact.map((c) => ({ designId: c.d, format: c.f, quantity: c.q }));
    if (items.length === 0) throw new Error("metadata.items vide");
  } catch (err) {
    console.error("[stripe-webhook] metadata illisible:", err);
    return NextResponse.json({ error: "Metadata invalide" }, { status: 400 });
  }

  // Adresse de livraison (selon la version d'API, elle vit à différents endroits)
  const anySession = session as unknown as {
    shipping_details?: { name?: string; address?: Stripe.Address };
    collected_information?: { shipping_details?: { name?: string; address?: Stripe.Address } };
  };
  const shippingDetails =
    anySession.collected_information?.shipping_details ?? anySession.shipping_details;
  const addr = shippingDetails?.address;
  const customer = session.customer_details;

  const { orderId, alreadyExisted } = await createPaidOrder({
    provider: "stripe",
    paymentId: session.id,
    email: customer?.email ?? "",
    customerName: shippingDetails?.name ?? customer?.name ?? "",
    shipping: {
      name: shippingDetails?.name ?? customer?.name ?? "",
      line1: addr?.line1 ?? "",
      line2: addr?.line2 ?? undefined,
      postalCode: addr?.postal_code ?? "",
      city: addr?.city ?? "",
      country: addr?.country ?? "FR",
      phone: customer?.phone ?? undefined,
      email: customer?.email ?? "",
    },
    items,
    amountTotal: session.amount_total ?? 0,
  });

  // Lance la production (rendu HD + Printoclock + email).
  if (!alreadyExisted) {
    await fulfillOrder(orderId);
  }

  return NextResponse.json({ received: true });
}
