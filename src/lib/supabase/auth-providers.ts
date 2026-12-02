import "server-only";

/**
 * Whether "Continue with Google" is switched on for the studio's Supabase
 * project (Authentication → Sign In / Providers → Google).
 *
 * Read from Supabase's public settings endpoint and cached for five minutes, so
 * the button appears on the login page by itself once the owner turns Google
 * on, and is never shown while it would fail.
 */
export async function isGoogleSignInEnabled(): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return false;
  try {
    const response = await fetch(`${url.replace(/\/$/, "")}/auth/v1/settings`, {
      headers: { apikey: key },
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return false;
    const settings = (await response.json()) as { external?: { google?: unknown } };
    return settings.external?.google === true;
  } catch {
    return false;
  }
}
