import Link from "next/link";
import { ArrowRight, Camera, Palette, Truck, Shield, Star } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { PRODUCTS, formatPrice } from "@/lib/products";

/**
 * Landing page — tunnel de vente anti-friction.
 * Un seul objectif : envoyer le visiteur (trafic Instagram/TikTok)
 * vers l'éditeur en un clic.
 */
export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        {/* ---- Hero ---- */}
        <section className="relative overflow-hidden">
          <div
            className="pointer-events-none absolute inset-0 opacity-40"
            style={{
              background:
                "radial-gradient(60% 50% at 50% 0%, rgba(212,175,55,0.18) 0%, rgba(0,0,0,0) 70%)",
            }}
          />
          <div className="container flex flex-col items-center py-24 text-center md:py-36">
            <p className="mb-5 text-xs font-semibold uppercase tracking-[0.35em] text-primary">
              Poster automobile personnalisé
            </p>
            <h1 className="max-w-3xl text-balance text-4xl font-bold leading-tight md:text-6xl">
              Votre voiture mérite mieux qu&apos;une photo dans votre téléphone.
            </h1>
            <p className="mt-6 max-w-xl text-balance text-base text-muted-foreground md:text-lg">
              Uploadez une photo, on détoure votre voiture automatiquement, vous choisissez le
              décor et le style — l&apos;IA rédige la fiche technique. Imprimé en qualité galerie,
              livré chez vous.
            </p>
            <Link href="/editor" className="mt-10">
              <Button size="lg" className="h-14 px-10 text-lg">
                Créer mon poster
                <ArrowRight className="h-5 w-5" />
              </Button>
            </Link>
            <p className="mt-4 text-xs text-muted-foreground">
              Sans compte · 2 minutes · Paiement sécurisé Stripe & PayPal
            </p>
          </div>
        </section>

        {/* ---- Comment ça marche ---- */}
        <section className="border-t border-border/60 bg-card/40">
          <div className="container grid gap-10 py-20 md:grid-cols-3">
            {[
              {
                icon: Camera,
                title: "1. Uploadez votre photo",
                text: "Notre IA détoure votre voiture automatiquement, pixel par pixel. Aucune retouche nécessaire.",
              },
              {
                icon: Palette,
                title: "2. Composez votre poster",
                text: "Décors iconiques (Daikoku, Route 66, circuit de nuit…), 3 styles graphiques, textes pré-remplis par IA.",
              },
              {
                icon: Truck,
                title: "3. Recevez-le chez vous",
                text: "Impression premium en France, expédition suivie sous tube renforcé. Email de tracking automatique.",
              },
            ].map((step) => (
              <div key={step.title} className="flex flex-col items-center text-center">
                <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-primary/40 bg-primary/10">
                  <step.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="mb-2 text-lg font-semibold">{step.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{step.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ---- Formats & prix ---- */}
        <section className="container py-20">
          <h2 className="mb-2 text-center text-3xl font-bold">Formats & tarifs</h2>
          <p className="mb-12 text-center text-sm text-muted-foreground">
            Papier photo premium 200g, couleurs profondes, sans encadrement.
          </p>
          <div className="mx-auto grid max-w-2xl gap-6 md:grid-cols-2">
            {(Object.keys(PRODUCTS) as (keyof typeof PRODUCTS)[]).map((format) => {
              const p = PRODUCTS[format];
              return (
                <div
                  key={format}
                  className="flex flex-col items-center rounded-lg border border-border bg-card p-8 text-center transition hover:border-primary/50"
                >
                  <p className="text-sm uppercase tracking-widest text-muted-foreground">{format}</p>
                  <p className="mt-1 text-lg font-medium">{p.label}</p>
                  <p className="mt-4 text-3xl font-bold text-primary">{formatPrice(p.price)}</p>
                  <Link href="/editor" className="mt-6 w-full">
                    <Button variant="outline" className="w-full">
                      Personnaliser
                    </Button>
                  </Link>
                </div>
              );
            })}
          </div>
        </section>

        {/* ---- Réassurance ---- */}
        <section className="border-t border-border/60 bg-card/40">
          <div className="container flex flex-col items-center gap-8 py-16 md:flex-row md:justify-center md:gap-16">
            {[
              { icon: Shield, text: "Paiement sécurisé Stripe & PayPal" },
              { icon: Star, text: "Impression qualité galerie" },
              { icon: Truck, text: "Expédition suivie 3-7 jours" },
            ].map((item) => (
              <div key={item.text} className="flex items-center gap-3 text-sm text-muted-foreground">
                <item.icon className="h-5 w-5 text-primary" />
                {item.text}
              </div>
            ))}
          </div>
        </section>

        {/* ---- CTA final ---- */}
        <section className="container flex flex-col items-center py-24 text-center">
          <h2 className="max-w-2xl text-balance text-3xl font-bold md:text-4xl">
            De la photo au poster d&apos;art, en 2 minutes.
          </h2>
          <Link href="/editor" className="mt-8">
            <Button size="lg" className="h-14 px-10 text-lg">
              Créer mon poster
              <ArrowRight className="h-5 w-5" />
            </Button>
          </Link>
        </section>
      </main>

      <footer className="border-t border-border/60 py-10">
        <div className="container flex flex-col items-center justify-between gap-4 text-xs text-muted-foreground md:flex-row">
          <p>© {new Date().getFullYear()} POD Posters — Posters automobiles personnalisés.</p>
          <p>Impression & expédition par notre partenaire Printoclock.</p>
        </div>
      </footer>
    </>
  );
}
