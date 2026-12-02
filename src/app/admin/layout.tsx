import type { Metadata } from "next";
import { Suspense } from "react";

import { signOutAction } from "@/app/admin/actions";
import { AdminSidebar, type AdminCounts } from "@/components/admin/AdminSidebar";
import { AdminNotice } from "@/components/admin/AdminNotice";
import { AdminSubmit } from "@/components/admin/AdminSubmit";
import { getAdminUser } from "@/lib/admin/auth";
import { NEW_ORDER_STATUSES } from "@/lib/order-status";
import { getPrisma } from "@/lib/prisma/db";
import { AdminShellLoading } from "@/components/admin/AdminLoading";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your studio",
  robots: { index: false, follow: false },
  // The dashboard installs as its own app, "Fufs Studio", opening on Today.
  manifest: "/studio-app.webmanifest",
  icons: { apple: [{ url: "/icons/studio-apple.png", sizes: "180x180", type: "image/png" }] },
  appleWebApp: { capable: true, title: "Fufs Studio", statusBarStyle: "default" },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<AdminShellLoading />}>
      <AdminWorkspace>{children}</AdminWorkspace>
    </Suspense>
  );
}

/** How many things are waiting for a first reply, for the menu badges. */
async function waitingCounts(): Promise<AdminCounts> {
  const prisma = getPrisma();
  try {
    const [orders, custom, bookings] = await Promise.all([
      prisma.orders.count({ where: { status: { in: [...NEW_ORDER_STATUSES] } } }),
      prisma.custom_order_requests.count({ where: { status: "pending_review" } }),
      prisma.appointment_requests.count({ where: { status: "pending_review" } }),
    ]);
    return { orders, custom, bookings };
  } catch {
    // Badges are a convenience: never let them take the whole studio down.
    return { orders: 0, custom: 0, bookings: 0 };
  }
}

async function AdminWorkspace({ children }: { children: React.ReactNode }) {
  const user = await getAdminUser();
  if (!user) return children;
  const counts = await waitingCounts();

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
        counts={counts}
        signOut={
          <form action={signOutAction}>
            <AdminSubmit variant="ghost" pendingLabel="Signing out…" className="w-full justify-start rounded-xl">
              Sign out
            </AdminSubmit>
          </form>
        }
      />
      <main
        id="admin-main"
        className="min-w-0 flex-1 px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-5 sm:px-6 sm:pt-8 lg:pb-12 xl:px-10"
      >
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
