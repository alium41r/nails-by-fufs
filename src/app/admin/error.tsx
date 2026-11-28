"use client";

import Link from "next/link";
import { AdminButton, adminButtonClass } from "@/components/admin/ui/controls";

export default function AdminError({ retry }: { retry: () => void }) {
  return (
    <section role="alert" className="rounded-xl border border-border bg-surface p-6 sm:p-8">
      <h1 className="text-xl font-semibold">This page couldn’t load</h1>
      <p className="mt-2 text-sm text-muted-foreground">Try again, or return to the overview.</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <AdminButton type="button" variant="primary" onClick={retry}>Try again</AdminButton>
        <Link href="/admin" className={adminButtonClass()}>Overview</Link>
      </div>
    </section>
  );
}
