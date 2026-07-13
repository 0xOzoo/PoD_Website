import "server-only";
import { createClient } from "@/lib/supabase/server";

/**
 * Vérifie que la requête provient d'un administrateur authentifié.
 * Un admin = un compte Supabase Auth dont l'email figure dans ADMIN_EMAILS.
 */
export async function getAdminUser() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) return null;

  const allowed = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  return allowed.includes(user.email.toLowerCase()) ? user : null;
}

/** À appeler en tête de chaque page/action admin : redirige vers le login sinon. */
export async function requireAdmin() {
  const { redirect } = await import("next/navigation");
  const user = await getAdminUser();
  if (!user) redirect("/admin/login");
  return user!;
}
