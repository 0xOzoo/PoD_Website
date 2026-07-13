"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { useCartStore } from "@/lib/store/cart-store";

/**
 * Page de confirmation.
 * - Stripe : le paiement est déjà confirmé (le webhook gère la production).
 * - PayPal : on capture le paiement ici (retour d'approbation), ce qui
 *   déclenche la production côté serveur.
 */

function SuccessInner() {
  const params = useSearchParams();
  const clear = useCartStore((s) => s.clear);
  const provider = params.get("provider");
  const pendingId = params.get("pending_id");
  const [state, setState] = useState<"loading" | "ok" | "error">(
    provider === "paypal" ? "loading" : "ok"
  );
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const captured = useRef(false);

  useEffect(() => {
    if (state === "ok") clear();
  }, [state, clear]);

  useEffect(() => {
    if (provider !== "paypal" || !pendingId || captured.current) return;
    captured.current = true;
    fetch("/api/checkout/paypal/capture", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pendingId }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setOrderNumber(data.orderNumber);
        setState("ok");
      })
      .catch(() => setState("error"));
  }, [provider, pendingId]);

  return (
    <main className="container flex max-w-xl flex-col items-center py-24 text-center">
      {state === "loading" && (
        <>
          <Loader2 className="h-14 w-14 animate-spin text-primary" />
          <h1 className="mt-6 text-2xl font-bold">Finalisation de votre paiement…</h1>
          <p className="mt-2 text-sm text-muted-foreground">Quelques secondes, ne fermez pas la page.</p>
        </>
      )}
      {state === "ok" && (
        <>
          <CheckCircle2 className="h-14 w-14 text-green-500" />
          <h1 className="mt-6 text-2xl font-bold">Commande confirmée 🏁</h1>
          {orderNumber && (
            <p className="mt-2 text-sm text-muted-foreground">Référence : {orderNumber}</p>
          )}
          <p className="mt-4 max-w-md text-balance text-muted-foreground">
            Votre poster part en impression haute définition. Vous recevrez un email de
            confirmation, puis un email avec le numéro de suivi dès l&apos;expédition.
          </p>
          <Link href="/" className="mt-8">
            <Button>Retour à l&apos;accueil</Button>
          </Link>
        </>
      )}
      {state === "error" && (
        <>
          <XCircle className="h-14 w-14 text-red-500" />
          <h1 className="mt-6 text-2xl font-bold">Le paiement n&apos;a pas abouti</h1>
          <p className="mt-4 text-muted-foreground">
            Votre panier est conservé — vous pouvez réessayer.
          </p>
          <Link href="/cart" className="mt-8">
            <Button>Retour au panier</Button>
          </Link>
        </>
      )}
    </main>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <>
      <SiteHeader />
      <Suspense
        fallback={
          <main className="container flex justify-center py-24">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
          </main>
        }
      >
        <SuccessInner />
      </Suspense>
    </>
  );
}
