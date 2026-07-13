import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "POD Posters — Votre voiture, en œuvre d'art",
  description:
    "Créez le poster premium de votre voiture en 2 minutes : détourage automatique, décors iconiques, textes générés par IA. Impression haute qualité, livrée chez vous.",
  openGraph: {
    title: "POD Posters — Votre voiture, en œuvre d'art",
    description:
      "Transformez la photo de votre voiture en poster d'art premium. Sans compte, en 2 minutes.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className="dark">
      <head>
        {/* Polices premium de l'éditeur (utilisées par le rendu canvas) */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Playfair+Display:wght@700&family=Oswald:wght@600&family=Space+Grotesk:wght@700&family=Montserrat:wght@700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
