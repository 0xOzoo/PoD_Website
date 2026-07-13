"use client";

import { useTransition } from "react";
import { Eye, EyeOff, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toggleBackdrop, deleteBackdrop } from "@/app/admin/backdrops/actions";

export function BackdropRowActions({ id, isActive }: { id: string; isActive: boolean }) {
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex shrink-0 gap-1">
      <Button
        size="icon"
        variant="ghost"
        className="h-8 w-8"
        disabled={pending}
        title={isActive ? "Masquer" : "Afficher"}
        onClick={() => startTransition(() => toggleBackdrop(id, !isActive))}
      >
        {isActive ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
      </Button>
      <Button
        size="icon"
        variant="ghost"
        className="h-8 w-8 text-red-400"
        disabled={pending}
        title="Supprimer"
        onClick={() => {
          if (confirm("Supprimer ce décor ?")) {
            startTransition(() => deleteBackdrop(id));
          }
        }}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
}
