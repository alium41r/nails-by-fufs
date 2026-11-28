import type { Metadata } from "next";
import { Suspense } from "react";

import { signOutAction } from "@/app/admin/actions";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminNotice } from "@/components/admin/AdminNotice";
import { AdminSubmit } from "@/components/admin/AdminSubmit";
import { getAdminUser } from "@/lib/admin/auth";
import AdminLoading from "./loading";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Control Center",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AdminWorkspace>{children}</AdminWorkspace>
    </Suspense>
  );
}

async function AdminWorkspace({ children }: { children: React.ReactNode }) {
  const user = await getAdminUser();
  if (!user) return children;

  return (
    <div className="admin-shell flex min-h-screen flex-col bg-background lg:flex-row">
      <a
        href="#admin-main"
        className="sr-only z-[80] rounded-lg bg-surface p-3 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <AdminSidebar
        email={user.email ?? null}
        signOut={
          <form action={signOutAction}>
            <AdminSubmit variant="ghost" pendingLabel="Signing out…" className="w-full justify-start">
              Sign out
            </AdminSubmit>
          </form>
        }
      />
      <main id="admin-main" className="min-w-0 flex-1 px-4 pb-12 pt-6 sm:px-6 sm:pt-9 xl:px-10">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
          <Suspense fallback={null}>
            <AdminNotice />
          </Suspense>
          {children}
        </div>
      </main>
    </div>
  );
}
