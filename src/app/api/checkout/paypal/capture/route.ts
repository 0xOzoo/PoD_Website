import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { capturePayPalOrder } from "@/lib/paypal";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPaidOrder, fulfillOrder, computeTotal, type CheckoutItemRef } from "@/lib/orders";

export const maxDuration = 300;

/**
 * POST /api/checkout/paypal/capture
 * Appelé par la page de confirmation au retour de PayPal :
 * capture le paiement puis lance le pipeline de production.
 */

const BodySchema = z.object({
  pendingId: z.string().uuid(),
});

export async function POST(req: NextRequest) {
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
  }

  const db = createAdminClient();
  const { data: pending } = await db
    .from("pending_checkouts")
    .select("id, items, paypal_order_id")
    .eq("id", parsed.data.pendingId)
    .single();

  if (!pending?.paypal_order_id) {
    return NextResponse.json({ error: "Session de paiement introuvable." }, { status: 404 });
  }

  const capture = await capturePayPalOrder(pending.paypal_order_id).catch((err) => {
    console.error("[paypal] capture échouée:", err);
    return null;
  });
  if (!capture || capture.status !== "COMPLETED") {
    return NextResponse.json({ error: "Le paiement PayPal n'a pas abouti." }, { status: 402 });
  }

  const items = pending.items as CheckoutItemRef[];
  const shipping = capture.shipping;

  const { orderId, orderNumber, alreadyExisted } = await createPaidOrder({
    provider: "paypal",
    paymentId: pending.paypal_order_id,
    email: capture.payerEmail,
    customerName: capture.payerName,
    shipping: {
      name: shipping?.name || capture.payerName,
      line1: shipping?.line1 ?? "",
      line2: shipping?.line2,
      postalCode: shipping?.postalCode ?? "",
      city: shipping?.city ?? "",
      country: shipping?.country ?? "FR",
      email: capture.payerEmail,
    },
    items,
    amountTotal: computeTotal(items),
  });

  if (!alreadyExisted) {
    await fulfillOrder(orderId);
    await db.from("pending_checkouts").delete().eq("id", pending.id);
  }

  return NextResponse.json({ orderNumber });
}
