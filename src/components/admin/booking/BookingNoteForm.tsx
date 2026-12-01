"use client";

import React, { useState, useTransition } from "react";

import { saveAppointmentNote } from "@/app/admin/booking-actions";
import { AdminButton, TextArea } from "@/components/admin/ui/controls";
import { ADMIN_NOTE_MAX } from "@/lib/admin/lifecycle";

/** The private note on a booking — only ever seen in the Control Center. */
export function BookingNoteForm({ id, initial }: { id: string; initial: string }) {
  const [note, setNote] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const result = await saveAppointmentNote({ id, note });
      if (result.ok) {
        setSaved(note);
        setFeedback({ ok: true, text: result.message });
      } else {
        setFeedback({ ok: false, text: result.error });
      }
    });
  };

  return (
    <form onSubmit={save} className="flex flex-col gap-3">
      <label htmlFor="booking-note" className="sr-only">
        Private note
      </label>
      <TextArea
        id="booking-note"
        value={note}
        onChange={(event) => {
          setNote(event.target.value);
          setFeedback(null);
        }}
        rows={3}
        maxLength={ADMIN_NOTE_MAX}
        placeholder="e.g. Prefers almond shape, bringing a friend"
      />
      <div className="flex flex-wrap items-center gap-3">
        <AdminButton type="submit" variant="secondary" disabled={pending || note === saved} aria-busy={pending}>
          {pending ? "Saving…" : "Save note"}
        </AdminButton>
        <span aria-live="polite" className="text-[13px]">
          {feedback && (
            <span className={feedback.ok ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400"}>
              {feedback.text}
            </span>
          )}
        </span>
      </div>
    </form>
  );
}
