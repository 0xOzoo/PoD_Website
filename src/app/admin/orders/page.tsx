import { requireAdmin } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { OrderStatusBadge } from "@/components/admin/order-status-badge";
import { RetryFulfillmentButton } from "@/components/admin/retry-fulfillment-button";
import { formatPrice, PRODUCTS } from "@/lib/products";
import type { OrderStatus, PosterFormat } from "@/types";

export const dynamic = "force-dynamic";

/**
 * Suivi complet des commandes : statut Printoclock, tracking,
 * relance manuelle de la production en cas d'erreur.
 */
export default async function AdminOrdersPage() {
  await requireAdmin();
  const db = createAdminClient();

  const { data: orders } = await db
    .from("orders")
    .select("*, order_items(format, quantity)")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Commandes</h1>

      <Card>
        <CardHeader>
          <CardTitle>
            {orders?.length ?? 0} commande{(orders?.length ?? 0) > 1 ? "s" : ""}
          </CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {!orders?.length ? (
            <p className="text-sm text-muted-foreground">Aucune commande.</p>
          ) : (
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th className="pb-2 font-medium">Référence</th>
                  <th className="pb-2 font-medium">Date</th>
                  <th className="pb-2 font-medium">Client</th>
                  <th className="pb-2 font-medium">Articles</th>
                  <th className="pb-2 font-medium">Paiement</th>
                  <th className="pb-2 font-medium">Statut</th>
                  <th className="pb-2 font-medium">Suivi colis</th>
                  <th className="pb-2 text-right font-medium">Montant</th>
                  <th className="pb-2" />
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-b border-border/50 align-top">
                    <td className="py-3 font-mono text-xs">
                      {o.order_number}
                      {o.printoclock_order_id && (
                        <p className="mt-0.5 text-[10px] text-muted-foreground">
                          POC: {o.printoclock_order_id}
                        </p>
                      )}
                    </td>
                    <td className="py-3 text-muted-foreground">
                      {new Date(o.created_at).toLocaleDateString("fr-FR")}
                    </td>
                    <td className="py-3">
                      <p>{o.customer_name}</p>
                      <p className="text-xs text-muted-foreground">{o.email}</p>
                    </td>
                    <td className="py-3 text-muted-foreground">
                      {(o.order_items as { format: PosterFormat; quantity: number }[])
                        .map((i) => `${i.quantity}× ${PRODUCTS[i.format]?.label ?? i.format}`)
                        .join(", ")}
                    </td>
                    <td className="py-3 capitalize text-muted-foreground">{o.payment_provider}</td>
                    <td className="py-3">
                      <OrderStatusBadge status={o.status as OrderStatus} />
                    </td>
                    <td className="py-3">
                      {o.tracking_number ? (
                        o.tracking_url ? (
                          <a
                            href={o.tracking_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-primary hover:underline"
                          >
                            {o.tracking_number}
                          </a>
                        ) : (
                          o.tracking_number
                        )
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="py-3 text-right">{formatPrice(o.amount_total)}</td>
                    <td className="py-3 pl-3">
                      {o.status === "error" && <RetryFulfillmentButton orderId={o.id} />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
