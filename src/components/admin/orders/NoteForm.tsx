"use client";

import { useActionState, useId, useState } from "react";

import { AdminButton, TextArea } from "@/components/admin/ui/controls";
import { ADMIN_NOTE_MAX } from "@/lib/admin/lifecycle";
import type { QuickActionResult } from "./action-result";
import type { StudioAction } from "./QuickAction";

/** The studio's private note, with one Save button that only wakes up when the note changed. */
export function NoteForm({ action, id, defaultValue }: { action: StudioAction; id: string; defaultValue: string }) {
  const fieldId = useId();
  const [saved, setSaved] = useState(defaultValue);
  const [value, setValue] = useState(defaultValue);
  const [state, formAction, pending] = useActionState(async (previous: QuickActionResult, data: FormData) => {
    const result = await action(previous, data);
    if (result?.ok) setSaved(String(data.get("admin_note") ?? "").trim());
    return result;
  }, null);
  const changed = value.trim() !== saved.trim();

  return (
    <form action={formAction} className="grid gap-2">
      <input type="hidden" name="id" value={id} />
      <label htmlFor={fieldId} className="text-sm font-medium text-foreground">
        Private note <span className="text-xs font-normal text-muted-foreground">only you see this</span>
      </label>
      <TextArea
        id={fieldId}
        name="admin_note"
        rows={3}
        maxLength={ADMIN_NOTE_MAX}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="e.g. Paid by JazzCash on Monday"
      />
      <div className="flex flex-wrap items-center gap-3">
        <AdminButton type="submit" size="sm" variant={changed ? "primary" : "secondary"} disabled={pending || !changed}>
          {pending ? "Saving…" : "Save note"}
        </AdminButton>
        <p aria-live="polite" className="text-sm text-muted-foreground">
          {state && !state.ok ? <span className="text-danger">{state.error}</span> : !changed && state?.ok ? "Saved" : changed ? "Not saved yet" : ""}
        </p>
      </div>
    </form>
  );
}
