import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 60;

/**
 * POST /api/remove-bg  (multipart/form-data, champ "image")
 * 1. Envoie la photo à l'API Remove.bg pour supprimer l'arrière-plan.
 * 2. Stocke le PNG détouré dans Supabase Storage (bucket public "uploads").
 * 3. Renvoie l'URL publique du détourage, utilisée par l'éditeur.
 */

const MAX_SIZE = 12 * 1024 * 1024; // 12 Mo

export async function POST(req: NextRequest) {
  const apiKey = process.env.REMOVE_BG_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Détourage non configuré (REMOVE_BG_API_KEY manquante)." },
      { status: 503 }
    );
  }

  const formData = await req.formData().catch(() => null);
  const file = formData?.get("image");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Aucune image reçue." }, { status: 400 });
  }
  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: "Image trop lourde (max 12 Mo)." }, { status: 413 });
  }
  if (!file.type.startsWith("image/")) {
    return NextResponse.json({ error: "Format de fichier non supporté." }, { status: 415 });
  }

  // 1. Appel Remove.bg
  const rbForm = new FormData();
  rbForm.append("image_file", file);
  rbForm.append("size", "auto");
  rbForm.append("format", "png");

  const rbRes = await fetch("https://api.remove.bg/v1.0/removebg", {
    method: "POST",
    headers: { "X-Api-Key": apiKey },
    body: rbForm,
  });

  if (!rbRes.ok) {
    const detail = await rbRes.text().catch(() => "");
    console.error("[remove-bg] échec:", rbRes.status, detail);
    return NextResponse.json(
      { error: "Le détourage automatique a échoué. Réessayez avec une autre photo." },
      { status: 502 }
    );
  }

  const cutout = Buffer.from(await rbRes.arrayBuffer());

  // 2. Upload Supabase Storage
  const db = createAdminClient();
  const filePath = `cutouts/${crypto.randomUUID()}.png`;
  const { error: uploadError } = await db.storage
    .from("uploads")
    .upload(filePath, cutout, { contentType: "image/png" });
  if (uploadError) {
    console.error("[remove-bg] upload échoué:", uploadError);
    return NextResponse.json({ error: "Stockage de l'image échoué." }, { status: 500 });
  }

  const { data } = db.storage.from("uploads").getPublicUrl(filePath);
  return NextResponse.json({ cutoutUrl: data.publicUrl });
}
