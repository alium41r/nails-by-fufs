import { cn } from "@/lib/utils";

/**
 * Studio dashboard loading screens.
 *
 * `AdminPageLoading` sits inside the dashboard (the menu stays put) and is
 * shaped like a typical studio page: a title, a row of filter chips and a list
 * of cards. `AdminShellLoading` is the first paint before the sign-in check
 * finishes, so it also draws the menu frame in the dashboard's own colours.
 * Both wait a beat before fading in, so quick page changes show no boxes.
 */

function Bone({ className }: { className: string }) {
  return <div aria-hidden="true" className={cn("skeleton", className)} />;
}

export function AdminPageLoading() {
  return (
    <div role="status" aria-busy="true" className="skeleton-in flex w-full flex-col gap-6">
      <span className="sr-only">Loading…</span>
      <div className="flex flex-col gap-2.5">
        <Bone className="h-3 w-28 rounded-full" />
        <Bone className="h-8 w-64 max-w-full rounded-xl" />
        <Bone className="h-4 w-80 max-w-full rounded-full" />
      </div>
      <div className="flex gap-2 overflow-hidden">
        {["w-20", "w-24", "w-24", "w-20"].map((width, index) => (
          <Bone key={index} className={cn("h-10 shrink-0 rounded-full", width)} />
        ))}
      </div>
      <div className="flex flex-col gap-3">
        {[0, 1, 2, 3].map((row) => (
          <div key={row} className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:p-5">
            <Bone className="h-3 w-24 rounded-full" />
            <Bone className="h-5 w-48 max-w-full rounded-full" />
            <div className="flex gap-2">
              <Bone className="h-10 w-28 rounded-xl" />
              <Bone className="h-10 w-24 rounded-xl" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminShellLoading() {
  return (
    <div className="admin-shell flex min-h-screen flex-col bg-background lg:flex-row">
      <div className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-border bg-surface px-4 lg:hidden" aria-hidden="true">
        <Bone className="size-9 rounded-xl" />
        <Bone className="h-4 w-24 rounded-full" />
      </div>
      <div className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-2 border-r border-border bg-surface p-4 lg:flex" aria-hidden="true">
        <Bone className="mb-4 h-10 w-36 rounded-xl" />
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <Bone key={item} className="h-10 w-full rounded-xl" />
        ))}
      </div>
      <main className="min-w-0 flex-1 px-4 pt-5 sm:px-6 sm:pt-8 xl:px-10">
        <div className="mx-auto w-full max-w-6xl">
          <AdminPageLoading />
        </div>
      </main>
    </div>
  );
}
