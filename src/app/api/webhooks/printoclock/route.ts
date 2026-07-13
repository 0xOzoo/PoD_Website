import { NextRequest, NextResponse } from "next/server";
import { verifyPrintoclockWebhook } from "@/lib/printoclock";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendShippingEmail } from "@/lib/email";
import type { OrderStatus } from "@/types";

/**
 * POST /api/webhooks/printoclock
 * Notifications de l'imprimeur : changement de statut de production
 * et, surtout, numéro de suivi du colis. Dès réception du tracking,
 * l'email de suivi personnalisé est envoyé automatiquement au client.
 *
 * Payload attendu (à ajuster selon le contrat réel Printoclock) :
 * {
 *   "external_reference": "POD-260713-AB3F9",  // notre order_number
 *   "order_id": "poc_123",                      // id Printoclock
 *   "status": "in_production" | "shipped" | "delivered" | "cancelled",
 *   "tracking_number": "6A123456789FR",
 *   "tracking_url": "https://laposte.fr/...",
 *   "carrier": "Colissimo"
 * }
 */

const STATUS_MAP: Record<string, OrderStatus> = {
  received: "sent_to_printer",
  in_production: "in_production",
  printing: "in_production",
  shipped: "shipped",
  delivered: "delivered",
  cancelled: "cancelled",
};

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature =
    req.headers.get("x-printoclock-signature") ?? req.headers.get("x-webhook-signature");

  if (!verifyPrintoclockWebhook(rawBody, signature)) {
    return NextResponse.json({ error: "Signature invalide" }, { status: 401 });
  }

  let payload: {
    external_reference?: string;
    order_id?: string;
    status?: string;
    tracking_number?: string;
    tracking_url?: string;
    carrier?: string;
  };
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }

  const db = createAdminClient();

  // Retrouve la commande par référence interne ou id Printoclock
  let query = db.from("orders").select("*");
  if (payload.external_reference) {
    query = query.eq("order_number", payload.external_reference);
  } else if (payload.order_id) {
    query = query.eq("printoclock_order_id", payload.order_id);
  } else {
    return NextResponse.json({ error: "Référence manquante" }, { status: 400 });
  }
  const { data: order } = await query.maybeSingle();
  if (!order) {
    return NextResponse.json({ error: "Commande inconnue" }, { status: 404 });
  }

  const updates: Record<string, unknown> = {};
  const mappedStatus = payload.status ? STATUS_MAP[payload.status] : undefined;
  if (mappedStatus) updates.status = mappedStatus;

  const isNewTracking = Boolean(payload.tracking_number) && !order.tracking_number;
  if (payload.tracking_number) {
    updates.tracking_number = payload.tracking_number;
    updates.tracking_url = payload.tracking_url ?? null;
  }

  if (Object.keys(updates).length > 0) {
    await db.from("orders").update(updates).eq("id", order.id);
  }
  await db.from("order_events").insert({
    order_id: order.id,
    type: `printoclock_${payload.status ?? "update"}`,
    payload,
  });

  // Envoi automatique de l'email de suivi dès que le tracking apparaît
  if (isNewTracking && payload.tracking_number) {
    await sendShippingEmail({
      to: order.email,
      orderNumber: order.order_number,
      customerName: order.customer_name,
      trackingNumber: payload.tracking_number,
      trackingUrl: payload.tracking_url,
      carrier: payload.carrier,
    });
  }

  return NextResponse.json({ received: true });
}
