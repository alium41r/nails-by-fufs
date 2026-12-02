import { NextResponse, type NextRequest } from "next/server";

import { isAdminUser } from "@/config/admin";
import { adminReturnPath } from "@/lib/admin/return-path";
import { createSupabaseServerClient } from "@/lib/supabase/ssr";

/**
 * Where Google sends the owner back after "Continue with Google".
 *
 * Exchanges the one-time code for a session, then applies the same allowlist
 * as every other admin check (`ADMIN_EMAILS` / `ADMIN_USER_IDS`). Any Google
 * account that is not on the list is signed straight back out and shown "This
 * account does not have access" — it never gets a session on this site.
 */
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = adminReturnPath(searchParams.get("next"));
  const toLogin = (error: string) =>
    NextResponse.redirect(new URL(`/admin/login?error=${error}&next=${encodeURIComponent(next)}`, origin));

  if (!code) return toLogin(searchParams.get("error") ? "oauth" : "auth");

  const supabase = await createSupabaseServerClient();
  if (!supabase) return toLogin("not_configured");

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return toLogin("oauth");

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!isAdminUser(user)) {
    await supabase.auth.signOut();
    return toLogin("not_admin");
  }

  return NextResponse.redirect(new URL(next, origin));
}
