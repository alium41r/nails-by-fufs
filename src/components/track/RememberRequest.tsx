"use client";

import { useEffect } from "react";
import { rememberRequest, type RequestKind } from "@/lib/my-requests";

/**
 * Adds a tracking page to "Your requests on this device" when it is opened, so
 * a link opened on a new phone shows up on `/track` next time too. Renders
 * nothing. Keeps the original date when the request is already remembered.
 */
export function RememberRequest({
  kind,
  token,
  reference,
  summary,
  createdAt,
}: {
  kind: RequestKind;
  token: string;
  reference: string;
  summary: string;
  createdAt: string;
}) {
  useEffect(() => {
    rememberRequest({ kind, token, reference, summary, createdAt });
  }, [kind, token, reference, summary, createdAt]);
  return null;
}
