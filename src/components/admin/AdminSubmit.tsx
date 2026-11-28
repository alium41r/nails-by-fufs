"use client";

import { useFormStatus } from "react-dom";
import { AdminButton } from "./ui/controls";

export function AdminSubmit({
  children,
  pendingLabel = "Saving…",
  disabled,
  ...props
}: React.ComponentProps<typeof AdminButton> & { pendingLabel?: string }) {
  const { pending } = useFormStatus();

  return (
    <AdminButton type="submit" {...props} disabled={pending || disabled} aria-busy={pending}>
      {pending ? pendingLabel : children}
    </AdminButton>
  );
}
