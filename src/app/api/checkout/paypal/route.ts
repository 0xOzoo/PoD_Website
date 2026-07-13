import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createPayPalOrder } from "@/lib/paypal";
import { createAdminClient } from "@/lib/supabase/admin";
import { computeTotal } from "@/lib/orders";

/**
 * POST /api/checkout/paypal
 * Crée une commande PayPal et renvoie l'URL d'approbation.
 * Le contenu du panier est stocké côté serveur (table pending_checkouts)
 * puis relu à la capture — jamais confié au client.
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

  const db = createAdminClient();
  const { data: designs } = await db
    .from("designs")
    .select("id")
    .in("id", items.map((i) => i.designId));
  if (!designs || designs.length !== new Set(items.map((i) => i.designId)).size) {
    return NextResponse.json({ error: "Un design du panier est introuvable." }, { status: 400 });
  }

  // Stocke le panier côté serveur pour la capture
  const { data: pending, error } = await db
    .from("pending_checkouts")
    .insert({ items })
    .select("id")
    .single();
  if (error || !pending) {
    return NextResponse.json({ error: "Initialisation du paiement échouée." }, { status: 500 });
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const amountTotal = computeTotal(items);

  try {
    const order = await createPayPalOrder({
      amountTotal,
      reference: pending.id,
      returnUrl: `${siteUrl}/checkout/success?provider=paypal&pending_id=${pending.id}`,
      cancelUrl: `${siteUrl}/cart`,
    });

    await db.from("pending_checkouts").update({ paypal_order_id: order.id }).eq("id", pending.id);

    return NextResponse.json({ url: order.approveUrl });
  } catch (err) {
    console.error("[paypal] création échouée:", err);
    return NextResponse.json({ error: "PayPal indisponible pour le moment." }, { status: 502 });
  }
}
