"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { fulfillOrder } from "@/lib/orders";

/** Relance la production d'une commande en erreur (rendu HD + Printoclock). */
export async function retryFulfillment(orderId: string) {
  await requireAdmin();

  const db = createAdminClient();
  // Repasse la commande en "paid" pour que le pipeline la reprenne
  await db.from("orders").update({ status: "paid" }).eq("id", orderId).eq("status", "error");
  await fulfillOrder(orderId);

  revalidatePath("/admin/orders");
}
