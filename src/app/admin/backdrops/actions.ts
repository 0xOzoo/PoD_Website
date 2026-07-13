"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";

/** Gestion des décors (fonds) disponibles dans l'éditeur. */

const BackdropSchema = z.object({
  name: z.string().min(1).max(80),
  category: z.string().min(1).max(60),
  image_url: z.string().url(),
  thumbnail_url: z.string().url().optional().or(z.literal("")),
});

export async function createBackdrop(formData: FormData) {
  await requireAdmin();

  const parsed = BackdropSchema.safeParse({
    name: formData.get("name"),
    category: formData.get("category"),
    image_url: formData.get("image_url"),
    thumbnail_url: formData.get("thumbnail_url") ?? "",
  });
  if (!parsed.success) throw new Error("Formulaire invalide.");

  const db = createAdminClient();
  const slug = parsed.data.name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  await db.from("backdrops").insert({
    name: parsed.data.name,
    slug: `${slug}-${Date.now().toString(36)}`,
    category: parsed.data.category,
    image_url: parsed.data.image_url,
    thumbnail_url: parsed.data.thumbnail_url || null,
    is_active: true,
  });

  revalidatePath("/admin/backdrops");
}

export async function toggleBackdrop(id: string, isActive: boolean) {
  await requireAdmin();
  const db = createAdminClient();
  await db.from("backdrops").update({ is_active: isActive }).eq("id", id);
  revalidatePath("/admin/backdrops");
}

export async function deleteBackdrop(id: string) {
  await requireAdmin();
  const db = createAdminClient();
  await db.from("backdrops").delete().eq("id", id);
  revalidatePath("/admin/backdrops");
}
