import type { PosterDesign } from "@/types";

/**
 * Moteur de rendu du poster — API Canvas 2D pure.
 *
 * Ce module est ISOMORPHE : il est utilisé
 *  - côté client (HTMLCanvasElement) pour la preview temps réel AVEC watermark,
 *  - côté serveur (@napi-rs/canvas) pour le fichier HD SANS watermark après paiement.
 *
 * Le watermark est dessiné DANS les pixels du canvas (fusion destructive) :
 * inspecter le DOM ou capturer l'écran ne permet pas de récupérer une image propre.
 */

/** Sous-ensemble de l'API Canvas 2D utilisé (compatible DOM et @napi-rs/canvas). */
export type Ctx2D = CanvasRenderingContext2D;

/** Sources d'images décodées, prêtes à être dessinées. */
export interface PosterAssets {
  backdrop: CanvasImageSource | null;
  cutout: CanvasImageSource | null;
}

export interface DrawOptions {
  /** true = preview publique → watermark incrusté. false = fichier d'impression. */
  watermark: boolean;
  /** Famille de police effective (côté serveur : nom enregistré via GlobalFonts). */
  fontFamily?: string;
}

interface Dim {
  width: number;
  height: number;
}

function imgSize(img: CanvasImageSource): Dim {
  const anyImg = img as { width?: number; height?: number; naturalWidth?: number; naturalHeight?: number };
  return {
    width: anyImg.naturalWidth || anyImg.width || 1,
    height: anyImg.naturalHeight || anyImg.height || 1,
  };
}

/** Dessine une image en "cover" dans un rectangle. */
function drawCover(ctx: Ctx2D, img: CanvasImageSource, x: number, y: number, w: number, h: number) {
  const s = imgSize(img);
  const scale = Math.max(w / s.width, h / s.height);
  const dw = s.width * scale;
  const dh = s.height * scale;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  ctx.restore();
}

/** Dessine la voiture détourée selon le placement relatif (x,y = centre, scale = largeur relative). */
function drawCutout(ctx: Ctx2D, design: PosterDesign, cutout: CanvasImageSource, zone: { x: number; y: number; w: number; h: number }) {
  const s = imgSize(cutout);
  const targetW = zone.w * design.placement.scale;
  const targetH = targetW * (s.height / s.width);
  const cx = zone.x + zone.w * design.placement.x;
  const cy = zone.y + zone.h * design.placement.y;
  // Ombre portée subtile sous la voiture
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.55)";
  ctx.shadowBlur = targetW * 0.03;
  ctx.shadowOffsetY = targetH * 0.02;
  ctx.drawImage(cutout, cx - targetW / 2, cy - targetH / 2, targetW, targetH);
  ctx.restore();
}

function font(size: number, family: string, weight = "") {
  return `${weight ? weight + " " : ""}${Math.round(size)}px ${family}`;
}

/** Coupe un texte en lignes qui tiennent dans maxWidth. */
function wrapText(ctx: Ctx2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/* ------------------------------------------------------------------ */
/* Thème 1 : Fiche Technique                                           */
/* ------------------------------------------------------------------ */
function drawSpecSheet(ctx: Ctx2D, W: number, H: number, design: PosterDesign, assets: PosterAssets, family: string) {
  const imageH = H * 0.62;

  // Zone image
  ctx.fillStyle = "#111114";
  ctx.fillRect(0, 0, W, imageH);
  if (assets.backdrop) drawCover(ctx, assets.backdrop, 0, 0, W, imageH);
  if (assets.cutout) drawCutout(ctx, design, assets.cutout, { x: 0, y: 0, w: W, h: imageH });

  // Dégradé de transition vers le panneau
  const grad = ctx.createLinearGradient(0, imageH * 0.82, 0, imageH);
  grad.addColorStop(0, "rgba(10,10,12,0)");
  grad.addColorStop(1, "rgba(10,10,12,1)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, imageH * 0.8, W, imageH * 0.2);

  // Panneau bas
  ctx.fillStyle = "#0A0A0C";
  ctx.fillRect(0, imageH, W, H - imageH);

  const pad = W * 0.08;
  let y = imageH + H * 0.075;

  // Ligne accent
  ctx.fillStyle = design.accentColor;
  ctx.fillRect(pad, y - H * 0.045, W * 0.09, H * 0.006);

  // Titre
  ctx.fillStyle = design.textColor;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.font = font(H * 0.052, family, "bold");
  ctx.fillText((design.texts.title || `${design.make} ${design.model}`).toUpperCase(), pad, y, W - pad * 2);

  // Sous-titre
  y += H * 0.032;
  ctx.font = font(H * 0.018, family);
  ctx.fillStyle = design.accentColor;
  const subtitle = (design.texts.subtitle || design.year || "").toUpperCase();
  if (subtitle) ctx.fillText(subtitle, pad, y, W - pad * 2);

  // Grille de specs (2 colonnes)
  const specs = design.texts.specs.filter((s) => s.value.trim());
  const colW = (W - pad * 2) / 2;
  const rowH = H * 0.042;
  const startY = y + H * 0.045;
  specs.slice(0, 8).forEach((spec, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const sx = pad + col * colW;
    const sy = startY + row * rowH;
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(sx, sy + rowH * 0.55, colW - W * 0.04, 1.5);
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.font = font(H * 0.0135, family);
    ctx.fillText(spec.label.toUpperCase(), sx, sy, colW - W * 0.05);
    ctx.fillStyle = design.textColor;
    ctx.font = font(H * 0.019, family, "bold");
    ctx.fillText(spec.value, sx, sy + rowH * 0.42, colW - W * 0.05);
  });
}

/* ------------------------------------------------------------------ */
/* Thème 2 : Histoire du Modèle                                        */
/* ------------------------------------------------------------------ */
function drawHeritage(ctx: Ctx2D, W: number, H: number, design: PosterDesign, assets: PosterAssets, family: string) {
  // Fond plein cadre
  ctx.fillStyle = "#111114";
  ctx.fillRect(0, 0, W, H);
  if (assets.backdrop) drawCover(ctx, assets.backdrop, 0, 0, W, H * 0.78);
  if (assets.cutout) drawCutout(ctx, design, assets.cutout, { x: 0, y: 0, w: W, h: H * 0.78 });

  // Grand dégradé bas
  const grad = ctx.createLinearGradient(0, H * 0.5, 0, H * 0.85);
  grad.addColorStop(0, "rgba(8,8,10,0)");
  grad.addColorStop(1, "rgba(8,8,10,1)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, H * 0.5, W, H * 0.35);
  ctx.fillStyle = "#08080A";
  ctx.fillRect(0, H * 0.85, W, H * 0.15);

  const pad = W * 0.1;
  let y = H * 0.7;

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  // Année / sous-titre au-dessus du titre
  const kicker = (design.texts.subtitle || design.year || "").toUpperCase();
  if (kicker) {
    ctx.fillStyle = design.accentColor;
    ctx.font = font(H * 0.016, family);
    ctx.fillText(kicker, W / 2, y, W - pad * 2);
  }

  // Titre centré
  y += H * 0.055;
  ctx.fillStyle = design.textColor;
  ctx.font = font(H * 0.055, family, "bold");
  ctx.fillText((design.texts.title || `${design.make} ${design.model}`).toUpperCase(), W / 2, y, W - pad * 1.2);

  // Filet accent
  y += H * 0.028;
  ctx.fillStyle = design.accentColor;
  ctx.fillRect(W / 2 - W * 0.05, y, W * 0.1, H * 0.004);

  // Corps de texte (histoire)
  y += H * 0.045;
  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.font = font(H * 0.0165, family);
  const lines = wrapText(ctx, design.texts.body, W - pad * 2);
  const lineH = H * 0.026;
  lines.slice(0, 7).forEach((line, i) => {
    ctx.fillText(line, W / 2, y + i * lineH, W - pad * 2);
  });

  ctx.textAlign = "left";
}

/* ------------------------------------------------------------------ */
/* Thème 3 : Carte Collection                                          */
/* ------------------------------------------------------------------ */
function drawCollectorCard(ctx: Ctx2D, W: number, H: number, design: PosterDesign, assets: PosterAssets, family: string) {
  // Fond sombre texturé
  ctx.fillStyle = "#0B0B10";
  ctx.fillRect(0, 0, W, H);
  const bgGrad = ctx.createRadialGradient(W / 2, H * 0.3, W * 0.1, W / 2, H / 2, H);
  bgGrad.addColorStop(0, "rgba(60,60,80,0.35)");
  bgGrad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Cadre de la carte
  const m = W * 0.06;
  const cardX = m, cardY = m, cardW = W - m * 2, cardH = H - m * 2;
  ctx.strokeStyle = design.accentColor;
  ctx.lineWidth = W * 0.008;
  ctx.strokeRect(cardX, cardY, cardW, cardH);
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = W * 0.002;
  ctx.strokeRect(cardX + W * 0.012, cardY + W * 0.012, cardW - W * 0.024, cardH - W * 0.024);

  const pad = cardX + W * 0.05;
  const innerW = cardW - W * 0.1;

  // Bandeau titre
  let y = cardY + H * 0.06;
  ctx.fillStyle = design.textColor;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.font = font(H * 0.038, family, "bold");
  ctx.fillText((design.texts.title || `${design.make} ${design.model}`).toUpperCase(), pad, y, innerW * 0.72);
  // Année à droite façon "HP"
  if (design.year) {
    ctx.textAlign = "right";
    ctx.fillStyle = design.accentColor;
    ctx.font = font(H * 0.03, family, "bold");
    ctx.fillText(design.year, pad + innerW, y);
    ctx.textAlign = "left";
  }

  // Fenêtre image
  const imgY = y + H * 0.02;
  const imgH = H * 0.44;
  ctx.fillStyle = "#101014";
  ctx.fillRect(pad, imgY, innerW, imgH);
  if (assets.backdrop) drawCover(ctx, assets.backdrop, pad, imgY, innerW, imgH);
  if (assets.cutout) drawCutout(ctx, design, assets.cutout, { x: pad, y: imgY, w: innerW, h: imgH });
  ctx.strokeStyle = design.accentColor;
  ctx.lineWidth = W * 0.004;
  ctx.strokeRect(pad, imgY, innerW, imgH);

  // Sous-titre / type
  let ty = imgY + imgH + H * 0.045;
  const sub = (design.texts.subtitle || `${design.make} • ${design.year}`).toUpperCase();
  ctx.fillStyle = design.accentColor;
  ctx.font = font(H * 0.017, family);
  ctx.fillText(sub, pad, ty, innerW);

  // Barres de statistiques
  ty += H * 0.035;
  const stats = design.texts.stats.slice(0, 5);
  const barH = H * 0.014;
  const rowH = H * 0.052;
  const labelW = innerW * 0.34;
  stats.forEach((stat, i) => {
    const sy = ty + i * rowH;
    ctx.fillStyle = design.textColor;
    ctx.font = font(H * 0.016, family, "bold");
    ctx.fillText(stat.label.toUpperCase(), pad, sy + barH, labelW - W * 0.02);
    // Fond de barre
    const bx = pad + labelW;
    const bw = innerW - labelW - innerW * 0.12;
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(bx, sy, bw, barH);
    // Valeur
    const v = Math.max(0, Math.min(100, stat.value));
    ctx.fillStyle = design.accentColor;
    ctx.fillRect(bx, sy, bw * (v / 100), barH);
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.font = font(H * 0.014, family);
    ctx.textAlign = "right";
    ctx.fillText(String(v), pad + innerW, sy + barH);
    ctx.textAlign = "left";
  });

  // Corps optionnel (description courte)
  if (design.texts.body) {
    const by = ty + stats.length * rowH + H * 0.02;
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.font = font(H * 0.0145, family);
    const lines = wrapText(ctx, design.texts.body, innerW);
    lines.slice(0, 3).forEach((line, i) => ctx.fillText(line, pad, by + i * H * 0.022, innerW));
  }
}

/* ------------------------------------------------------------------ */
/* Watermark destructif                                                */
/* ------------------------------------------------------------------ */
function drawWatermark(ctx: Ctx2D, W: number, H: number) {
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `bold ${Math.round(W * 0.045)}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.translate(W / 2, H / 2);
  ctx.rotate(-Math.PI / 6);
  const stepX = W * 0.55;
  const stepY = H * 0.16;
  for (let row = -6; row <= 6; row++) {
    for (let col = -2; col <= 2; col++) {
      const offset = row % 2 === 0 ? 0 : stepX / 2;
      ctx.fillText("APERÇU • POD POSTERS", col * stepX + offset, row * stepY);
    }
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Point d'entrée                                                      */
/* ------------------------------------------------------------------ */
export function drawPoster(
  ctx: Ctx2D,
  W: number,
  H: number,
  design: PosterDesign,
  assets: PosterAssets,
  options: DrawOptions
) {
  const family = options.fontFamily || "sans-serif";
  ctx.clearRect(0, 0, W, H);

  switch (design.theme) {
    case "spec_sheet":
      drawSpecSheet(ctx, W, H, design, assets, family);
      break;
    case "heritage":
      drawHeritage(ctx, W, H, design, assets, family);
      break;
    case "collector_card":
      drawCollectorCard(ctx, W, H, design, assets, family);
      break;
  }

  if (options.watermark) drawWatermark(ctx, W, H);
}
