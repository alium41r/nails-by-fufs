export default function AdminLoading() {
  return (
    <div role="status" className="w-full max-w-5xl rounded-2xl bg-background p-5 sm:p-7">
      <span className="text-sm font-medium text-muted-foreground">Loading your workspace…</span>
      <div aria-hidden="true" className="mt-5 grid gap-5 motion-safe:animate-pulse">
        <div className="h-9 w-2/5 rounded-lg bg-surface-subtle" />
        <div className="grid gap-3 sm:grid-cols-3">
          {[1, 2, 3].map((slot) => (
            <div key={slot} className="h-24 rounded-xl border border-border bg-surface-subtle/60" />
          ))}
        </div>
        <div className="h-32 rounded-xl border border-border bg-surface-subtle/60" />
      </div>
    </div>
  );
}
