import { Badge } from "@/components/ui/badge";
import type { OrderStatus } from "@/types";

const CONFIG: Record<OrderStatus, { label: string; variant: "success" | "warning" | "destructive" | "secondary" }> = {
  paid: { label: "Payée", variant: "secondary" },
  processing: { label: "Génération HD", variant: "warning" },
  sent_to_printer: { label: "Chez l'imprimeur", variant: "warning" },
  in_production: { label: "En production", variant: "warning" },
  shipped: { label: "Expédiée", variant: "success" },
  delivered: { label: "Livrée", variant: "success" },
  cancelled: { label: "Annulée", variant: "destructive" },
  error: { label: "Erreur", variant: "destructive" },
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const c = CONFIG[status] ?? { label: status, variant: "secondary" as const };
  return <Badge variant={c.variant}>{c.label}</Badge>;
}
