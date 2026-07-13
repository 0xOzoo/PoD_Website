import { requireAdmin } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { createBackdrop } from "./actions";
import { BackdropRowActions } from "@/components/admin/backdrop-row-actions";
import type { Backdrop } from "@/types";

export const dynamic = "force-dynamic";

/** Gestion des images de fond proposées dans l'éditeur. */
export default async function AdminBackdropsPage() {
  await requireAdmin();
  const db = createAdminClient();
  const { data } = await db.from("backdrops").select("*").order("sort_order");
  const backdrops = (data ?? []) as Backdrop[];

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Décors de l&apos;éditeur</h1>

      <Card>
        <CardHeader>
          <CardTitle>Ajouter un décor</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createBackdrop} className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="name">Nom</Label>
              <Input id="name" name="name" placeholder="Daikoku PA — Japon" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="category">Catégorie</Label>
              <Input id="category" name="category" placeholder="Urbain / Circuit / Nature…" required />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="image_url">URL de l&apos;image (haute résolution)</Label>
              <Input
                id="image_url"
                name="image_url"
                type="url"
                placeholder="https://…/daikoku.jpg (idéalement ≥ 3500px de large)"
                required
              />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="thumbnail_url">URL de la miniature (optionnel)</Label>
              <Input id="thumbnail_url" name="thumbnail_url" type="url" placeholder="https://…/daikoku-thumb.jpg" />
            </div>
            <Button type="submit" className="md:col-span-2">
              Ajouter le décor
            </Button>
          </form>
          <p className="mt-3 text-xs text-muted-foreground">
            Astuce : uploadez vos images dans le bucket Supabase Storage « uploads » (dossier
            backdrops/) puis collez l&apos;URL publique ici.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{backdrops.length} décor(s)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {backdrops.map((b) => (
              <div key={b.id} className="overflow-hidden rounded-lg border border-border">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={b.thumbnail_url ?? b.image_url}
                  alt={b.name}
                  className={`aspect-[4/3] w-full object-cover ${b.is_active ? "" : "opacity-40 grayscale"}`}
                />
                <div className="flex items-center justify-between gap-2 p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{b.name}</p>
                    <p className="text-xs text-muted-foreground">{b.category}</p>
                  </div>
                  <BackdropRowActions id={b.id} isActive={b.is_active} />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
