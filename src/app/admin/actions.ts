"use server";

import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/ssr";

/**
 * Session actions for the studio dashboard.
 *
 * The product, photo, collection, order, custom-request and booking actions that
 * used to live here were replaced by result-returning actions that the one-tap
 * screens call:
 *   - products, photos, collections → `src/lib/admin/catalogue-actions.ts` and
 *     `src/app/admin/catalogue-lifecycle-actions.ts` (version-token guarded, and
 *     every photo action checks the photo belongs to the set);
 *   - orders, custom requests → `src/app/admin/order-actions.ts`;
 *   - bookings → `src/app/admin/booking-actions.ts`.
 */

export async function signOutAction() {
  const supabase = await createSupabaseServerClient();
  await supabase?.auth.signOut();
  redirect("/admin/login");
}
