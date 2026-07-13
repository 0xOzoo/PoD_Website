import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { renderPosterHD } from "@/lib/poster/server-render";
import { submitPrintOrder, type ShippingAddress } from "@/lib/printoclock";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { PRODUCTS, SHIPPING_PRICE } from "@/lib/products";
import type { PosterDesign, PosterFormat } from "@/types";

/**
 * Pipeline de commande automatisé :
 *   paiement validé (webhook Stripe / capture PayPal)
 *     → createPaidOrder()   : enregistrement de la commande
 *     → fulfillOrder()      : rendu HD sans watermark
 *                             → upload Supabase Storage (bucket privé "prints")
 *                             → envoi automatique à l'API Printoclock
 *                             → email de confirmation client
 */

export interface CheckoutItemRef {
  designId: string;
  format: PosterFormat;
  quantity: number;
}

/** Recalcule le total serveur (anti-manipulation des prix côté client). */
export function computeTotal(items: CheckoutItemRef[]): number {
  const itemsTotal = items.reduce(
    (sum, item) => sum + PRODUCTS[item.format].price * item.quantity,
    0
  );
  return itemsTotal + SHIPPING_PRICE;
}

function generateOrderNumber(): string {
  const now = new Date();
  const stamp = now.toISOString().slice(2, 10).replace(/-/g, "");
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `POD-${stamp}-${rand}`;
}

/** Enregistre une commande payée + ses lignes. Idempotent sur payment_id. */
export async function createPaidOrder(params: {
  provider: "stripe" | "paypal";
  paymentId: string;
  email: string;
  customerName: string;
  shipping: ShippingAddress;
  items: CheckoutItemRef[];
  amountTotal: number;
}): Promise<{ orderId: string; orderNumber: string; alreadyExisted: boolean }> {
  const db = createAdminClient();

  // Idempotence : les webhooks Stripe peuvent être rejoués.
  const { data: existing } = await db
    .from("orders")
    .select("id, order_number")
    .eq("payment_id", params.paymentId)
    .maybeSingle();
  if (existing) {
    return { orderId: existing.id, orderNumber: existing.order_number, alreadyExisted: true };
  }

  const orderNumber = generateOrderNumber();
  const { data: order, error } = await db
    .from("orders")
    .insert({
      order_number: orderNumber,
      email: params.email,
      customer_name: params.customerName,
      shipping: params.shipping,
      status: "paid",
      payment_provider: params.provider,
      payment_id: params.paymentId,
      amount_total: params.amountTotal,
      currency: "eur",
    })
    .select("id")
    .single();
  if (error || !order) throw new Error(`Insertion commande échouée: ${error?.message}`);

  const itemRows = params.items.map((item) => ({
    order_id: order.id,
    design_id: item.designId,
    format: item.format,
    quantity: item.quantity,
    unit_price: PRODUCTS[item.format].price,
  }));
  const { error: itemsError } = await db.from("order_items").insert(itemRows);
  if (itemsError) throw new Error(`Insertion lignes de commande échouée: ${itemsError.message}`);

  await db.from("order_events").insert({
    order_id: order.id,
    type: "payment_confirmed",
    payload: { provider: params.provider, payment_id: params.paymentId },
  });

  return { orderId: order.id, orderNumber, alreadyExisted: false };
}

/**
 * Exécute la production : rendu HD, upload, envoi Printoclock, email client.
 * En cas d'échec, la commande passe en statut "error" (visible dans l'admin)
 * sans perdre le paiement.
 */
export async function fulfillOrder(orderId: string): Promise<void> {
  const db = createAdminClient();

  const { data: order } = await db
    .from("orders")
    .select("*, order_items(*, designs(design))")
    .eq("id", orderId)
    .single();
  if (!order) throw new Error(`Commande introuvable: ${orderId}`);
  if (order.status !== "paid") return; // déjà traitée ou en cours

  await db.from("orders").update({ status: "processing" }).eq("id", orderId);

  try {
    const printItems: { format: PosterFormat; quantity: number; fileUrl: string }[] = [];

    for (const item of order.order_items as {
      id: string;
      format: PosterFormat;
      quantity: number;
      designs: { design: PosterDesign } | null;
    }[]) {
      const design = item.designs?.design;
      if (!design) throw new Error(`Design manquant pour la ligne ${item.id}`);

      // 1. Rendu HD sans watermark
      const png = await renderPosterHD(design);

      // 2. Upload dans le bucket privé "prints"
      const filePath = `${order.order_number}/${item.id}.png`;
      const { error: uploadError } = await db.storage
        .from("prints")
        .upload(filePath, png, { contentType: "image/png", upsert: true });
      if (uploadError) throw new Error(`Upload fichier print échoué: ${uploadError.message}`);

      // 3. URL signée 7 jours pour que Printoclock récupère le fichier
      const { data: signed, error: signError } = await db.storage
        .from("prints")
        .createSignedUrl(filePath, 60 * 60 * 24 * 7);
      if (signError || !signed) throw new Error(`Signature URL échouée: ${signError?.message}`);

      await db
        .from("order_items")
        .update({ print_file_url: filePath })
        .eq("id", item.id);

      printItems.push({ format: item.format, quantity: item.quantity, fileUrl: signed.signedUrl });
    }

    // 4. Envoi automatique à Printoclock
    const result = await submitPrintOrder({
      reference: order.order_number,
      items: printItems,
      shipping: order.shipping as ShippingAddress,
    });

    await db
      .from("orders")
      .update({ status: "sent_to_printer", printoclock_order_id: result.printoclockOrderId })
      .eq("id", orderId);
    await db.from("order_events").insert({
      order_id: orderId,
      type: "sent_to_printer",
      payload: { printoclock_order_id: result.printoclockOrderId },
    });

    // 5. Email de confirmation client
    await sendOrderConfirmationEmail({
      to: order.email,
      orderNumber: order.order_number,
      customerName: order.customer_name,
      amountTotal: order.amount_total,
      items: (order.order_items as { format: PosterFormat; quantity: number }[]).map((i) => ({
        label: PRODUCTS[i.format].label,
        quantity: i.quantity,
      })),
    });
  } catch (err) {
    console.error(`[orders] fulfillment échoué pour ${orderId}:`, err);
    await db.from("orders").update({ status: "error" }).eq("id", orderId);
    await db.from("order_events").insert({
      order_id: orderId,
      type: "fulfillment_error",
      payload: { message: err instanceof Error ? err.message : String(err) },
    });
  }
}
