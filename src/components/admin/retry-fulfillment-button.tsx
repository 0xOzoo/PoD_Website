"use client";

import { useTransition } from "react";
import { Loader2, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { retryFulfillment } from "@/app/admin/orders/actions";

export function RetryFulfillmentButton({ orderId }: { orderId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={() => startTransition(() => retryFulfillment(orderId))}
    >
      {pending ? <Loader2 className="h-3 w-3 animate-spin" /> : <RotateCw className="h-3 w-3" />}
      Relancer
    </Button>
  );
}
