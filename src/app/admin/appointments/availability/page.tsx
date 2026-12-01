import type { Metadata } from "next";

import { loadTakenSlots } from "@/app/book-appointment/availability";
import { OpeningHoursEditor } from "@/components/admin/booking/OpeningHoursEditor";
import { AdminPageHeader } from "@/components/admin/ui/primitives";
import { requireAdmin } from "@/lib/admin/auth";
import { getSiteContent } from "@/lib/site-content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Opening hours — Studio Control Center",
  robots: { index: false, follow: false },
};

/** The owner's week: what the public booking calendar is built from. */
export default async function OpeningHoursPage() {
  await requireAdmin("/admin/appointments/availability");
  const now = new Date();
  const [{ booking }, taken] = await Promise.all([
    getSiteContent(),
    loadTakenSlots(now).catch(() => new Set<string>()),
  ]);

  return (
    <div className="flex max-w-3xl flex-col gap-7">
      <AdminPageHeader
        back={{ href: "/admin/appointments", label: "← Bookings" }}
        title="Opening hours"
        description="Set your week once. Customers can only pick times inside these hours that nobody else has."
      />
      <OpeningHoursEditor initial={booking} taken={[...taken]} nowIso={now.toISOString()} />
    </div>
  );
}
