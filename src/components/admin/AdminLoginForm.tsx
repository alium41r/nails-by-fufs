"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";

import { AdminButton, Field, TextInput } from "@/components/admin/ui/controls";
import { adminReturnPath } from "@/lib/admin/return-path";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

const ERROR_COPY: Record<string, string> = {
  not_admin:
    "This account does not have access. Sign in with your studio admin account.",
  not_configured:
    "Studio sign-in is unavailable right now.",
  auth: "Check your email and password and try again.",
  oauth: "Google sign-in didn't finish. Please try again.",
};

export function AdminLoginForm({ googleEnabled = false }: { googleEnabled?: boolean }) {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "/admin";
  const initialError = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(initialError ? ERROR_COPY[initialError] ?? null : null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);

  const handleGoogle = async () => {
    if (isRedirecting) return;
    setIsRedirecting(true);
    setError(null);
    try {
      const supabase = createSupabaseBrowserClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(adminReturnPath(next))}`;
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo, queryParams: { prompt: "select_account" } },
      });
      if (oauthError) {
        setError(ERROR_COPY.oauth);
        setIsRedirecting(false);
      }
      // On success the browser is already on its way to Google.
    } catch {
      setError(ERROR_COPY.not_configured);
      setIsRedirecting(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });

      if (signInError) {
        // Deliberately generic: never reveal whether the account exists.
        setError(ERROR_COPY.auth);
        setIsSubmitting(false);
        return;
      }

      /*
       * A full navigation, not `router.replace()`.
       *
       * The destination is gated by `src/proxy.ts`, which decides from the session
       * *cookie* — a cookie this request has only just written. A client-side
       * transition asks the App Router to fetch the route, and its cache already
       * holds the pre-sign-in answer for `/admin` (a redirect back to this page),
       * so the owner was signed in but left staring at the sign-in form.
       *
       * A document-level navigation re-runs the proxy with the new cookie and
       * cannot be served from that cache. It is also the honest thing to do here:
       * every server component in the admin tree has to be re-rendered with the
       * session that now exists.
       */
      const target = adminReturnPath(next);
      window.location.replace(target);
    } catch {
      setError(ERROR_COPY.not_configured);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {googleEnabled && (
        <>
          <button
            type="button"
            onClick={handleGoogle}
            disabled={isRedirecting}
            className="inline-flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-border bg-surface text-sm font-semibold text-foreground transition-colors hover:bg-surface-subtle disabled:opacity-60"
          >
            <GoogleMark />
            {isRedirecting ? "Opening Google…" : "Continue with Google"}
          </button>
          <div className="flex items-center gap-3 text-xs text-muted-foreground" aria-hidden="true">
            <span className="h-px flex-1 bg-border" />
            or use your email
            <span className="h-px flex-1 bg-border" />
          </div>
        </>
      )}
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <Field label="Email" htmlFor="admin-email">
        <TextInput
          id="admin-email"
          type="email"
          autoComplete="username"
          autoCapitalize="none"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </Field>

      <Field label="Password" htmlFor="admin-password">
        <TextInput
          id="admin-password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </Field>

      {error && (
        <p
          role="alert"
          className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-[13px] leading-relaxed text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
        >
          {error}
        </p>
      )}

      <AdminButton type="submit" variant="primary" disabled={isSubmitting} className="w-full">
        {isSubmitting ? "Signing in…" : "Sign in"}
      </AdminButton>
    </form>
    </div>
  );
}

/** Google's four-colour "G", drawn inline so no external image is loaded. */
function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
