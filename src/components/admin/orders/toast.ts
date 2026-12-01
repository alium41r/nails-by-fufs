/**
 * A tiny studio-wide "it worked" announcer.
 *
 * One-tap buttons often disappear the moment they succeed (a confirmed order
 * leaves the "Needs your reply" list), so their own success text would vanish
 * with them. They announce here instead and `AdminNotice` in the layout shows
 * the message as a toast that survives the refresh.
 */

export const STUDIO_TOAST_EVENT = "studio:toast";

export function announce(message: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<string>(STUDIO_TOAST_EVENT, { detail: message }));
}
