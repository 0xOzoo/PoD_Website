# 🏁 POD Car Posters

Application e-commerce **Print-on-Demand** premium, clé en main, spécialisée dans les **posters personnalisés pour passionnés d'automobile**. Optimisée conversion (trafic Instagram/TikTok) : parcours **100 % invité**, de la photo au paiement en moins de 2 minutes.

## Stack

| Brique | Choix |
| --- | --- |
| Framework | **Next.js 14** (App Router, React Server Components) |
| Base de données / Auth admin / Storage | **Supabase** |
| UI | **Tailwind CSS** + composants style **shadcn/ui** — thème sombre premium |
| IA (pré-remplissage des textes) | **API Anthropic — Claude Haiku** (`claude-haiku-4-5`, sorties JSON structurées) |
| Détourage automatique | **Remove.bg** |
| Paiement | **Stripe Checkout** + **PayPal** (REST v2) — invité, sans compte |
| Impression & livraison | **Printoclock** (API + webhooks de suivi) |
| Emails transactionnels | **Resend** |
| Rendu poster | Canvas 2D isomorphe : preview client watermarkée / fichier HD serveur via `@napi-rs/canvas` |

## Parcours client (tunnel anti-friction)

1. **Landing** épurée → CTA unique « Créer mon poster »
2. **Éditeur** en 4 étapes :
   1. Upload photo → **détourage automatique** (Remove.bg)
   2. Choix de la **scène** (fonds stockés en base, gérés depuis l'admin) + drag & drop de la voiture
   3. **Thème** (Fiche Technique / Histoire du Modèle / Carte Collection) + **génération IA** des textes dès la saisie marque/modèle (champs vides si véhicule inconnu) + personnalisation libre (textes, 5 polices premium, couleurs)
   4. Format (A3 / 50×70) → **ajout au panier**
3. **Checkout direct** Stripe ou PayPal (adresse collectée par la page de paiement)
4. **Confirmation** + emails automatiques (confirmation, puis tracking à l'expédition)

### Sécurité anti-vol de l'aperçu

Le watermark est **fusionné dans les pixels du canvas** (`drawPoster(..., { watermark: true })`) : inspection du code, export du canvas ou capture d'écran donnent toujours une image filigranée. Le fichier propre n'existe **que côté serveur**, généré **après paiement** (`renderPosterHD`) et stocké dans un bucket **privé** (`prints`) accessible uniquement par URL signée transmise à l'imprimeur.

## Automatisation des commandes

```
Paiement validé (webhook Stripe / capture PayPal)
  → createPaidOrder()   commande + lignes en base (idempotent)
  → fulfillOrder()      rendu HD sans watermark (@napi-rs/canvas)
                        → upload bucket privé "prints"
                        → envoi automatique à l'API Printoclock (URL signée 7 jours)
                        → email de confirmation client
Webhook Printoclock (statut / tracking)
  → mise à jour commande + historique (order_events)
  → email de suivi automatique dès réception du numéro de tracking
```

En cas d'échec de production, la commande passe en statut `error` — visible dans l'admin avec un bouton **Relancer**.

## Interface admin (`/admin`)

- **Tableau de bord** : chiffre d'affaires, volume, commandes en cours / en erreur
- **Commandes** : statut Printoclock, numéro de suivi, relance de production
- **Décors** : ajout / activation / suppression des fonds de l'éditeur

Accès : comptes **Supabase Auth** (email + mot de passe) dont l'email figure dans `ADMIN_EMAILS`.

---

## Installation

### 1. Dépendances

```bash
npm install
```

### 2. Supabase

1. Créez un projet sur [supabase.com](https://supabase.com).
2. Exécutez `supabase/migrations/0001_init.sql` dans le **SQL Editor** (crée les tables, la RLS, les buckets `uploads`/`prints` et 6 décors de démonstration).
3. Créez votre compte admin : **Authentication → Users → Add user** (email + mot de passe), puis ajoutez cet email dans `ADMIN_EMAILS`.

### 3. Variables d'environnement

```bash
cp .env.example .env.local
```

Remplissez chaque clé (Supabase, Anthropic, Remove.bg, Stripe, PayPal, Printoclock, Resend). Tout est documenté dans le fichier.

### 4. Webhooks

| Service | URL à configurer | Événement |
| --- | --- | --- |
| Stripe | `https://votre-domaine.com/api/webhooks/stripe` | `checkout.session.completed` |
| Printoclock | `https://votre-domaine.com/api/webhooks/printoclock` | statuts + tracking |

En local : `stripe listen --forward-to localhost:3000/api/webhooks/stripe`.

### 5. Polices du rendu HD (optionnel mais recommandé)

Le rendu serveur utilise les TTF de `assets/fonts/`. Téléchargez depuis Google Fonts et déposez :

```
assets/fonts/BebasNeue-Regular.ttf
assets/fonts/PlayfairDisplay-Bold.ttf
assets/fonts/Oswald-SemiBold.ttf
assets/fonts/SpaceGrotesk-Bold.ttf
assets/fonts/Montserrat-Bold.ttf
```

Sans ces fichiers, le rendu HD retombe sur une police système (la preview client, elle, utilise Google Fonts).

### 6. Lancer

```bash
npm run dev        # http://localhost:3000
npm run build      # build de production
```

## Déploiement (Vercel recommandé)

1. Poussez le repo et importez-le dans Vercel.
2. Renseignez toutes les variables d'environnement (`NEXT_PUBLIC_SITE_URL` = domaine de prod).
3. `@napi-rs/canvas` fonctionne nativement sur les fonctions Node de Vercel (déclaré dans `serverComponentsExternalPackages`).
4. Configurez les webhooks Stripe/Printoclock sur le domaine de production.

> ℹ️ Le rendu HD tourne dans le webhook Stripe (`maxDuration = 300`). Sur le plan Vercel Hobby (limité à 10-60 s), passez au plan Pro ou déportez `fulfillOrder` vers une queue (Supabase Edge Function, Inngest, QStash…).

## ⚠️ Intégration Printoclock — à finaliser

La documentation technique de l'API Printoclock n'est pas publique. **Toute l'intégration est isolée dans `src/lib/printoclock.ts`** avec des hypothèses standards (auth Bearer, `POST /orders`, webhook HMAC). Une fois vos identifiants API et la doc obtenus auprès de Printoclock :

1. Ajustez l'URL de base (`PRINTOCLOCK_API_URL`) et le mapping des champs dans `submitPrintOrder()`.
2. Ajustez les identifiants produits (`printoclockProductId` dans `src/lib/products.ts`).
3. Ajustez le mapping des statuts webhook dans `src/app/api/webhooks/printoclock/route.ts` (`STATUS_MAP`).

Rien d'autre à toucher : le pipeline (rendu, storage, emails, admin) est indépendant.

## Structure du projet

```
src/
  app/
    page.tsx                    Landing (CTA unique → éditeur)
    editor/                     Éditeur 4 étapes
    cart/                       Panier invité (localStorage)
    checkout/success/           Confirmation (+ capture PayPal)
    admin/                      Dashboard sécurisé (stats, commandes, décors)
    api/
      ai/generate/              Claude Haiku → textes du poster
      remove-bg/                Détourage + upload Supabase
      designs/                  Persistance du design (JSONB)
      checkout/stripe|paypal/   Création des paiements (prix recalculés serveur)
      webhooks/stripe/          Paiement validé → production automatique
      webhooks/printoclock/     Statuts imprimeur → tracking + email client
  components/
    editor/                     Canvas watermarké + 4 étapes
    admin/                      Badges, actions
    ui/                         Composants style shadcn/ui
  lib/
    poster/draw.ts              Moteur de rendu isomorphe (3 thèmes + watermark)
    poster/server-render.ts     Rendu HD @napi-rs/canvas (sans watermark)
    anthropic.ts                Client Claude Haiku (JSON structuré)
    printoclock.ts              Client API imprimeur (isolé, à mapper)
    orders.ts                   Pipeline paiement → impression → email
    stripe.ts / paypal.ts / email.ts / products.ts
supabase/migrations/0001_init.sql   Schéma complet + RLS + buckets + seed
```
