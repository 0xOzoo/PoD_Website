import "server-only";
import path from "node:path";
import fs from "node:fs";
import { createCanvas, loadImage, GlobalFonts } from "@napi-rs/canvas";
import type { PosterDesign } from "@/types";
import { PRODUCTS } from "@/lib/products";
import { POSTER_FONTS } from "@/lib/poster/themes";
import { drawPoster, type Ctx2D } from "@/lib/poster/draw";

/**
 * Rendu HAUTE DÉFINITION du poster côté serveur — SANS watermark.
 * Appelé uniquement après validation du paiement, pour générer le
 * fichier envoyé à l'imprimeur (Printoclock).
 */

let fontsRegistered = false;

/**
 * Enregistre les polices TTF présentes dans `assets/fonts/`.
 * Les fichiers sont optionnels : en leur absence le rendu retombe
 * sur la police système (sans-serif).
 */
function registerFonts() {
  if (fontsRegistered) return;
  fontsRegistered = true;
  const fontsDir = path.join(process.cwd(), "assets", "fonts");
  for (const f of POSTER_FONTS) {
    const filePath = path.join(fontsDir, f.file);
    if (fs.existsSync(filePath)) {
      try {
        GlobalFonts.registerFromPath(filePath, f.id);
      } catch (err) {
        console.warn(`[render] Police non chargée: ${f.file}`, err);
      }
    }
  }
}

function resolveFontFamily(fontId: string): string {
  registerFonts();
  const known = POSTER_FONTS.find((f) => f.id === fontId);
  if (known && GlobalFonts.has(known.id)) return known.id;
  return "sans-serif";
}

/**
 * Génère le PNG haute définition d'un design.
 * @returns Buffer PNG aux dimensions d'impression du format.
 */
export async function renderPosterHD(design: PosterDesign): Promise<Buffer> {
  const product = PRODUCTS[design.format];
  const W = product.printWidth;
  const H = product.printHeight;

  const [backdrop, cutout] = await Promise.all([
    design.backdropUrl ? loadImage(design.backdropUrl).catch(() => null) : Promise.resolve(null),
    design.cutoutUrl ? loadImage(design.cutoutUrl).catch(() => null) : Promise.resolve(null),
  ]);

  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext("2d") as unknown as Ctx2D;

  drawPoster(
    ctx,
    W,
    H,
    design,
    {
      backdrop: backdrop as unknown as CanvasImageSource | null,
      cutout: cutout as unknown as CanvasImageSource | null,
    },
    { watermark: false, fontFamily: resolveFontFamily(design.fontFamily) }
  );

  return canvas.toBuffer("image/png");
}
