import { NextResponse } from "next/server";

import { getAdminUser } from "@/lib/admin/auth";

/**
 * "Is the visitor one of the studio admins?" — nothing more.
 *
 * Used by the storefront to decide whether to show the studio shortcut. It
 * returns a single boolean (no email, no id), is never cached, and is only
 * called by browsers that already carry a sign-in cookie, so ordinary customers
 * never reach it.
 */
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getAdminUser();
  return NextResponse.json(
    { admin: Boolean(user) },
    { headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" } },
  );
}
