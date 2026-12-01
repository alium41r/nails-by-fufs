"use client";

import React, { useActionState, useEffect, useRef } from "react";
import { AlertCircle, Search } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { findMyRequest, type FindRequestState } from "@/app/track/actions";

const INITIAL_STATE: FindRequestState = {
  error: null,
  values: { reference: "", contact: "" },
  attempt: 0,
};

/**
 * Reference + phone/email lookup. Works without JavaScript too (it is a plain
 * form posting to a Server Action, which redirects on a match).
 */
export function FindRequestForm() {
  const [state, formAction, pending] = useActionState(findMyRequest, INITIAL_STATE);
  const referenceRef = useRef<HTMLInputElement>(null);
  const contactRef = useRef<HTMLInputElement>(null);

  // Move focus to the field that needs attention after a failed attempt.
  useEffect(() => {
    if (state.attempt === 0 || !state.error) return;
    (state.field === "contact" ? contactRef : referenceRef).current?.focus();
  }, [state]);

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4" aria-describedby={state.error ? "find-error" : undefined}>
      {/* Keyed by attempt so the fields keep what was typed after React resets the form. */}
      <div key={state.attempt} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          ref={referenceRef}
          id="find-reference"
          name="reference"
          label="Reference"
          placeholder="3F9A12BC"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={12}
          defaultValue={state.values.reference}
          aria-invalid={state.field === "reference" ? true : undefined}
          helperText="8 letters and numbers, on your confirmation."
          className="font-mono uppercase tracking-wider"
          required
        />
        <Input
          ref={contactRef}
          id="find-contact"
          name="contact"
          label="Phone number or email"
          placeholder="0300 1234567"
          autoComplete="tel"
          maxLength={254}
          defaultValue={state.values.contact}
          aria-invalid={state.field === "contact" ? true : undefined}
          helperText="The one you used when you sent it."
          required
        />
      </div>

      <div aria-live="polite" className="min-h-0">
        {state.error && (
          <p id="find-error" className="flex items-start gap-2 rounded-xl bg-danger-subtle px-4 py-3 text-sm text-danger">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {state.error}
          </p>
        )}
      </div>

      <Button type="submit" size="lg" isLoading={pending} leftIcon={<Search className="size-4" aria-hidden="true" />} className="sm:self-start">
        {pending ? "Looking…" : "Find my order"}
      </Button>
    </form>
  );
}
