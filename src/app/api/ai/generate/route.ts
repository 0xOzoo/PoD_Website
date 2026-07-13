import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generatePosterContent } from "@/lib/anthropic";

/**
 * POST /api/ai/generate
 * Pré-remplit les textes du poster via Claude Haiku dès que l'utilisateur
 * saisit marque + modèle. Champs vides si le véhicule est inconnu.
 */

const BodySchema = z.object({
  make: z.string().min(1).max(60),
  model: z.string().min(1).max(80),
  year: z.string().max(10).optional(),
  theme: z.enum(["spec_sheet", "heritage", "collector_card"]),
});

export async function POST(req: NextRequest) {
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Paramètres invalides" }, { status: 400 });
  }

  const content = await generatePosterContent(parsed.data);
  return NextResponse.json(content);
}
