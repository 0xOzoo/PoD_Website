"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { PosterDesign } from "@/types";
import { drawPoster } from "@/lib/poster/draw";
import { POSTER_FONTS } from "@/lib/poster/themes";
import { formatRatio } from "@/lib/products";
import { useEditorStore } from "@/lib/store/editor-store";

/**
 * Aperçu temps réel du poster (Canvas 2D).
 *
 * SÉCURITÉ ANTI-VOL : le watermark est dessiné directement dans les pixels
 * du canvas — il fait partie de l'image. Inspecter le DOM, sauvegarder le
 * canvas ou faire une capture d'écran donne toujours une image watermarkée.
 * Le fichier propre n'existe que côté serveur, généré après paiement.
 *
 * Interaction : glisser la voiture pour la repositionner (pointer events).
 */

const PREVIEW_WIDTH = 640;

export interface PosterCanvasHandle {
  /** Miniature watermarkée (pour le panier). */
  toThumbnail: () => string;
}

function useImage(url: string): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    if (!url) {
      setImg(null);
      return;
    }
    let cancelled = false;
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      if (!cancelled) setImg(image);
    };
    image.onerror = () => {
      if (!cancelled) setImg(null);
    };
    image.src = url;
    return () => {
      cancelled = true;
    };
  }, [url]);
  return img;
}

interface Props {
  design: PosterDesign;
  /** Autorise le déplacement de la voiture au doigt/souris. */
  interactive?: boolean;
  className?: string;
}

export const PosterCanvas = forwardRef<PosterCanvasHandle, Props>(
  ({ design, interactive = false, className }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const patchDesign = useEditorStore((s) => s.patchDesign);
    const backdrop = useImage(design.backdropUrl);
    const cutout = useImage(design.cutoutUrl);
    const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

    const W = PREVIEW_WIDTH;
    const H = Math.round(PREVIEW_WIDTH * formatRatio(design.format));

    useImperativeHandle(ref, () => ({
      toThumbnail: () => {
        const canvas = canvasRef.current;
        if (!canvas) return "";
        // Miniature réduite (le watermark est déjà incrusté dans les pixels)
        const thumb = document.createElement("canvas");
        thumb.width = 240;
        thumb.height = Math.round(240 * (canvas.height / canvas.width));
        const tctx = thumb.getContext("2d")!;
        tctx.drawImage(canvas, 0, 0, thumb.width, thumb.height);
        return thumb.toDataURL("image/jpeg", 0.8);
      },
    }));

    // Redessine à chaque changement de design ou d'assets
    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const fontDef = POSTER_FONTS.find((f) => f.id === design.fontFamily);
      const family = fontDef?.css ?? "sans-serif";

      const render = () =>
        drawPoster(ctx, W, H, design, { backdrop, cutout }, { watermark: true, fontFamily: family });

      // Attend le chargement des webfonts pour un premier rendu correct
      if (typeof document !== "undefined" && "fonts" in document) {
        document.fonts.ready.then(render).catch(render);
      }
      render();
    }, [design, backdrop, cutout, W, H]);

    // Déplacement de la voiture (drag)
    const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!interactive || !cutout) return;
      (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
      dragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        origX: design.placement.x,
        origY: design.placement.y,
      };
    };
    const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const drag = dragRef.current;
      const canvas = canvasRef.current;
      if (!drag || !canvas) return;
      const rect = canvas.getBoundingClientRect();
      const dx = (e.clientX - drag.startX) / rect.width;
      const dy = (e.clientY - drag.startY) / rect.height;
      patchDesign({
        placement: {
          ...design.placement,
          x: Math.min(1.4, Math.max(-0.4, drag.origX + dx)),
          y: Math.min(1.4, Math.max(-0.4, drag.origY + dy)),
        },
      });
    };
    const onPointerUp = () => {
      dragRef.current = null;
    };

    return (
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className={className}
        style={{
          width: "100%",
          height: "auto",
          touchAction: interactive ? "none" : undefined,
          cursor: interactive && cutout ? "grab" : undefined,
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onContextMenu={(e) => e.preventDefault()}
      />
    );
  }
);
PosterCanvas.displayName = "PosterCanvas";
