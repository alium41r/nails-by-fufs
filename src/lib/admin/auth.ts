import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";

import { isAdminConfigured, isAdminUser } from "@/config/admin";
import { createSupabaseServerClient } from "@/lib/supabase/ssr";

const readUser = cache(async () => {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { configured: false, user: null };

  const { data: { user } } = await supabase.auth.getUser();
  return { configured: true, user };
});

/** Authorizes protected pages and server actions independently of the proxy. */
export async function requireAdmin(next = "/admin") {
  const { configured, user } = await readUser();
  if (!configured) redirect("/admin/login?error=not_configured");
  if (!user) redirect(`/admin/login?next=${encodeURIComponent(next)}`);
  if (!isAdminUser(user)) redirect("/admin/login?error=not_admin");
  return user;
}

/** Non-redirecting variant for optional or action-specific admin behavior. */
export async function getAdminUser() {
  if (!isAdminConfigured()) return null;
  try {
    const { user } = await readUser();
    return isAdminUser(user) ? user : null;
  } catch {
    return null;
  }
}
