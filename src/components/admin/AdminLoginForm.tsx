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
};

export function AdminLoginForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "/admin";
  const initialError = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(initialError ? ERROR_COPY[initialError] ?? null : null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
  );
}
