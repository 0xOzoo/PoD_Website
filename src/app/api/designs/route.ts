import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * POST /api/designs — persiste le design du poster (JSONB) au moment de
 * l'ajout au panier. Le design servira au rendu HD après paiement.
 */

const DesignSchema = z.object({
  format: z.enum(["A3", "50x70"]),
  theme: z.enum(["spec_sheet", "heritage", "collector_card"]),
  cutoutUrl: z.string().url(),
  backdropId: z.string().uuid().nullable(),
  backdropUrl: z.string(),
  placement: z.object({
    x: z.number().min(-1).max(2),
    y: z.number().min(-1).max(2),
    scale: z.number().min(0.05).max(3),
  }),
  make: z.string().max(60),
  model: z.string().max(80),
  year: z.string().max(10),
  texts: z.object({
    title: z.string().max(120),
    subtitle: z.string().max(160),
    body: z.string().max(1200),
    specs: z.array(z.object({ label: z.string().max(40), value: z.string().max(60) })).max(10),
    stats: z.array(z.object({ label: z.string().max(40), value: z.number().min(0).max(100) })).max(6),
  }),
  fontFamily: z.string().max(60),
  textColor: z.string().max(20),
  accentColor: z.string().max(20),
});

export async function POST(req: NextRequest) {
  const parsed = DesignSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Design invalide", details: parsed.error.flatten() }, { status: 400 });
  }

  const db = createAdminClient();
  const { data, error } = await db
    .from("designs")
    .insert({ design: parsed.data })
    .select("id")
    .single();

  if (error || !data) {
    console.error("[designs] insertion échouée:", error);
    return NextResponse.json({ error: "Sauvegarde du design échouée." }, { status: 500 });
  }

  return NextResponse.json({ designId: data.id });
}
