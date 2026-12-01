/** What every one-tap studio action returns to the button that sent it. */
export type QuickActionResult =
  | { ok: true; message: string }
  | { ok: false; error: string }
  | null;
