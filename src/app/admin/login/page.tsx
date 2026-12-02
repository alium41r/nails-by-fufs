import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Sparkles } from "lucide-react";

import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { getAdminUser } from "@/lib/admin/auth";
import { adminReturnPath } from "@/lib/admin/return-path";
import { isGoogleSignInEnabled } from "@/lib/supabase/auth-providers";
import { InstallAppButton } from "@/components/pwa/InstallAppButton";

export const metadata: Metadata = {
  title: "Sign in | Studio",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const [user, { next }, googleEnabled] = await Promise.all([getAdminUser(), searchParams, isGoogleSignInEnabled()]);
  if (user) redirect(adminReturnPath(next));

  return (
    <div className="admin-shell grid min-h-screen place-items-center bg-background px-4 py-12">
      <div className="grid w-full max-w-sm gap-4">
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-7">
          <div className="mb-6">
            <span className="mb-4 grid size-10 place-items-center rounded-xl bg-accent-subtle text-accent">
              <Sparkles className="size-5" aria-hidden="true" />
            </span>
            <p className="text-sm font-medium text-accent">Nails by Fufs</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Sign in to your studio</h1>
            <p className="mt-2 text-sm text-muted-foreground">Sign in to see your orders, requests and bookings.</p>
          </div>
          <AdminLoginForm googleEnabled={googleEnabled} />
        </div>
        <InstallAppButton
          appName="Fufs Studio"
          label="Install the studio app"
          hint="Opens straight to your dashboard"
          className="w-full"
        />
        <Link href="/" className="justify-self-center text-sm font-medium text-muted-foreground hover:text-accent">Back to the shop</Link>
      </div>
    </div>
  );
}
