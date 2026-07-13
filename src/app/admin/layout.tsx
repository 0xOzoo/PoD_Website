import Link from "next/link";
import { LayoutDashboard, Package, ImageIcon } from "lucide-react";
import { getAdminUser } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

/**
 * Layout admin.
 * - Visiteur non authentifié : rendu nu (page de login).
 * - Admin authentifié : chrome avec navigation latérale.
 * La protection effective (redirect) est faite par chaque page via requireAdmin().
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getAdminUser();

  if (!user) return <>{children}</>;

  return (
    <div className="flex min-h-screen">
      <aside className="w-56 shrink-0 border-r border-border bg-card/60 p-5">
        <Link href="/" className="text-sm font-bold tracking-[0.2em]">
          POD<span className="text-primary">POSTERS</span>
        </Link>
        <p className="mt-1 text-xs text-muted-foreground">Administration</p>
        <nav className="mt-8 space-y-1 text-sm">
          <Link
            href="/admin"
            className="flex items-center gap-2 rounded-md px-3 py-2 text-foreground/80 transition hover:bg-secondary hover:text-foreground"
          >
            <LayoutDashboard className="h-4 w-4" /> Tableau de bord
          </Link>
          <Link
            href="/admin/orders"
            className="flex items-center gap-2 rounded-md px-3 py-2 text-foreground/80 transition hover:bg-secondary hover:text-foreground"
          >
            <Package className="h-4 w-4" /> Commandes
          </Link>
          <Link
            href="/admin/backdrops"
            className="flex items-center gap-2 rounded-md px-3 py-2 text-foreground/80 transition hover:bg-secondary hover:text-foreground"
          >
            <ImageIcon className="h-4 w-4" /> Décors
          </Link>
        </nav>
        <p className="mt-10 truncate text-xs text-muted-foreground">{user.email}</p>
      </aside>
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}
