import type { Metadata } from "next";
import Link from "next/link";
import { signInWithProvider } from "@/lib/auth-actions";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in with GitHub or Google to post problems, add fixes and vote.",
  robots: { index: false, follow: false },
};

const errors: Record<string, string> = {
  demo: "Demo mode has no login. Connect Supabase to use login.",
  config: "The login is not configured yet. Add the Supabase keys to .env.local.",
  oauth: "The provider did not start the login. Check the provider settings in Supabase.",
  exchange: "The login link expired. Try again.",
  "missing-code": "The login link was incomplete. Try again.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const configured = isSupabaseConfigured();

  return (
    <div className="wrap flex flex-col items-center py-12 sm:py-20">
      <div className="card w-full max-w-md p-6 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight">Sign in to FixTree</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Browsing needs no login. Sign in to post a problem, add a fix, or vote on what worked.
        </p>

        {error && errors[error] ? (
          <p role="alert" className="mt-4 rounded-lg border border-warn/40 bg-warn-soft px-3 py-2 text-sm text-warn">
            {errors[error]}
          </p>
        ) : null}

        <div className="mt-6 space-y-3">
          <form action={signInWithProvider}>
            <input type="hidden" name="provider" value="github" />
            <button type="submit" className="btn w-full" disabled={!configured}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 .5A11.5 11.5 0 0 0 .5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.54-3.88-1.54-.53-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.12 3.05.74.81 1.18 1.84 1.18 3.1 0 4.42-2.69 5.39-5.25 5.68.41.35.78 1.05.78 2.13v3.16c0 .31.21.67.8.55A11.5 11.5 0 0 0 23.5 12 11.5 11.5 0 0 0 12 .5Z" />
              </svg>
              Continue with GitHub
            </button>
          </form>

          <form action={signInWithProvider}>
            <input type="hidden" name="provider" value="google" />
            <button type="submit" className="btn w-full" disabled={!configured}>
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.5 12.3c0-.8-.07-1.6-.2-2.3H12v4.4h6.45a5.5 5.5 0 0 1-2.4 3.6v3h3.88c2.27-2.1 3.57-5.18 3.57-8.7Z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.96-1.08 7.94-2.9l-3.88-3a7.2 7.2 0 0 1-4.06 1.16 7.2 7.2 0 0 1-6.77-4.96H1.22v3.1A12 12 0 0 0 12 24Z" />
                <path fill="#FBBC05" d="M5.23 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.22a12 12 0 0 0 0 10.8l4.01-3.1Z" />
                <path fill="#EA4335" d="M12 4.76c1.77 0 3.35.6 4.6 1.8l3.42-3.42A12 12 0 0 0 1.22 6.6l4.01 3.1A7.2 7.2 0 0 1 12 4.76Z" />
              </svg>
              Continue with Google
            </button>
          </form>
        </div>

        {!configured ? (
          <p className="mt-4 rounded-lg border border-line bg-raised px-3 py-2 text-xs leading-relaxed text-muted">
            Supabase is not connected, so login is off. See the README setup steps.
          </p>
        ) : null}

        <p className="mt-6 text-xs leading-relaxed text-muted">
          By signing in you agree to the{" "}
          <Link href="/guidelines" className="link">
            guidelines
          </Link>
          . No medical, legal or emergency help here.
        </p>
      </div>

      <Link href="/problems" className="mt-6 text-sm text-muted underline underline-offset-2">
        Continue browsing without an account
      </Link>
    </div>
  );
}
