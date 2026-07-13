"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useEffect, useState } from "react";
import { useCartStore } from "@/lib/store/cart-store";
import { Button } from "@/components/ui/button";

/** En-tête du site — logo, CTA éditeur, panier avec compteur. */
export function SiteHeader() {
  const items = useCartStore((s) => s.items);
  // Évite le mismatch d'hydratation (panier en localStorage)
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const count = mounted ? items.reduce((n, i) => n + i.quantity, 0) : 0;

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur">
      <div className="container flex h-16 items-center justify-between">
        <Link href="/" className="text-lg font-bold tracking-[0.25em] text-foreground">
          POD<span className="text-primary">POSTERS</span>
        </Link>
        <nav className="flex items-center gap-3">
          <Link href="/editor">
            <Button size="sm">Créer mon poster</Button>
          </Link>
          <Link href="/cart" className="relative p-2 text-foreground/80 transition hover:text-foreground">
            <ShoppingBag className="h-5 w-5" />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                {count}
              </span>
            )}
          </Link>
        </nav>
      </div>
    </header>
  );
}
