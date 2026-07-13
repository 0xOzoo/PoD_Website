"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Minus, Plus, Trash2 } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { useCartStore } from "@/lib/store/cart-store";
import { PRODUCTS, SHIPPING_PRICE, formatPrice } from "@/lib/products";

/**
 * Panier invité → Checkout direct (Stripe ou PayPal).
 * Aucune création de compte : l'adresse de livraison est collectée
 * par la page de paiement elle-même (Stripe Checkout / PayPal).
 */
export default function CartPage() {
  const { items, removeItem, setQuantity } = useCartStore();
  const [mounted, setMounted] = useState(false);
  const [paying, setPaying] = useState<"stripe" | "paypal" | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => setMounted(true), []);

  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const total = subtotal + (items.length ? SHIPPING_PRICE : 0);

  const checkout = async (provider: "stripe" | "paypal") => {
    setPaying(provider);
    setError(null);
    try {
      const res = await fetch(`/api/checkout/${provider}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({ designId: i.designId, format: i.format, quantity: i.quantity })),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error ?? "Paiement indisponible.");
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue.");
      setPaying(null);
    }
  };

  return (
    <>
      <SiteHeader />
      <main className="container max-w-3xl py-12">
        <h1 className="mb-8 text-2xl font-bold">Votre panier</h1>

        {!mounted ? null : items.length === 0 ? (
          <div className="rounded-lg border border-border bg-card p-12 text-center">
            <p className="text-muted-foreground">Votre panier est vide.</p>
            <Link href="/editor">
              <Button className="mt-6">Créer mon poster</Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {items.map((item) => (
              <div key={item.id} className="flex gap-4 rounded-lg border border-border bg-card p-4">
                {item.previewDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.previewDataUrl}
                    alt={item.label}
                    className="h-28 w-auto rounded border border-border object-contain"
                  />
                ) : (
                  <div className="h-28 w-20 rounded bg-secondary" />
                )}
                <div className="flex flex-1 flex-col justify-between">
                  <div>
                    <p className="font-semibold">{item.label}</p>
                    <p className="text-sm text-muted-foreground">{PRODUCTS[item.format].label}</p>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => setQuantity(item.id, item.quantity - 1)}
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="w-6 text-center text-sm tabular-nums">{item.quantity}</span>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => setQuantity(item.id, item.quantity + 1)}
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                    <div className="flex items-center gap-4">
                      <p className="font-semibold">{formatPrice(item.unitPrice * item.quantity)}</p>
                      <button
                        onClick={() => removeItem(item.id)}
                        className="text-muted-foreground transition hover:text-red-400"
                        aria-label="Supprimer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            <div className="rounded-lg border border-border bg-card p-6">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>Sous-total</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Livraison suivie (tube renforcé)</span>
                  <span>{formatPrice(SHIPPING_PRICE)}</span>
                </div>
                <div className="flex justify-between border-t border-border pt-3 text-base font-bold">
                  <span>Total</span>
                  <span>{formatPrice(total)}</span>
                </div>
              </div>

              {error && <p className="mt-4 text-sm text-red-400">{error}</p>}

              <div className="mt-6 space-y-3">
                <Button
                  className="w-full"
                  size="lg"
                  disabled={paying !== null}
                  onClick={() => checkout("stripe")}
                >
                  {paying === "stripe" && <Loader2 className="h-5 w-5 animate-spin" />}
                  Payer par carte bancaire
                </Button>
                <Button
                  className="w-full bg-[#ffc439] text-black hover:bg-[#f0b62e]"
                  size="lg"
                  disabled={paying !== null}
                  onClick={() => checkout("paypal")}
                >
                  {paying === "paypal" && <Loader2 className="h-5 w-5 animate-spin" />}
                  Payer avec PayPal
                </Button>
              </div>
              <p className="mt-4 text-center text-xs text-muted-foreground">
                Sans création de compte. Adresse de livraison saisie à l&apos;étape de paiement.
              </p>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
