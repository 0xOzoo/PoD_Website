import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { OrderStatusBadge } from "@/components/admin/order-status-badge";
import { formatPrice } from "@/lib/products";
import type { OrderStatus } from "@/types";

export const dynamic = "force-dynamic";

/** Tableau de bord : CA, volume, commandes en cours, dernières commandes. */
export default async function AdminDashboardPage() {
  await requireAdmin();
  const db = createAdminClient();

  const { data: orders } = await db
    .from("orders")
    .select("id, order_number, email, status, amount_total, created_at")
    .order("created_at", { ascending: false });

  const all = orders ?? [];
  const revenue = all
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + o.amount_total, 0);
  const inProgress = all.filter((o) =>
    ["paid", "processing", "sent_to_printer", "in_production"].includes(o.status)
  ).length;
  const errored = all.filter((o) => o.status === "error").length;

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Tableau de bord</h1>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Chiffre d&apos;affaires</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-primary">{formatPrice(revenue)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Commandes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{all.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">En cours</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{inProgress}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">En erreur</CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-2xl font-bold ${errored ? "text-red-400" : ""}`}>{errored}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Dernières commandes</CardTitle>
        </CardHeader>
        <CardContent>
          {all.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aucune commande pour le moment.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th className="pb-2 font-medium">Référence</th>
                  <th className="pb-2 font-medium">Client</th>
                  <th className="pb-2 font-medium">Statut</th>
                  <th className="pb-2 text-right font-medium">Montant</th>
                </tr>
              </thead>
              <tbody>
                {all.slice(0, 10).map((o) => (
                  <tr key={o.id} className="border-b border-border/50">
                    <td className="py-2.5">
                      <Link href="/admin/orders" className="text-primary hover:underline">
                        {o.order_number}
                      </Link>
                    </td>
                    <td className="py-2.5 text-muted-foreground">{o.email}</td>
                    <td className="py-2.5">
                      <OrderStatusBadge status={o.status as OrderStatus} />
                    </td>
                    <td className="py-2.5 text-right">{formatPrice(o.amount_total)}</td>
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
