import Link from "next/link";
import { signOutAction } from "@/lib/auth-actions";
import { getViewer } from "@/lib/auth";
import { ThemeToggle } from "./theme-toggle";

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <svg
        width="28"
        height="28"
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="28" height="28" rx="8" fill="var(--brand)" />
        <path
          d="M8 19.5 14 8l6 11.5"
          stroke="var(--brand-ink)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M11 15.5h6" stroke="var(--brand-ink)" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
      <span className="text-lg font-bold tracking-tight">FixTree</span>
    </span>
  );
}

export async function SiteHeader() {
  const viewer = await getViewer();
  const signedIn = Boolean(viewer.user);

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/90 backdrop-blur">
      <div className="wrap flex h-16 items-center justify-between gap-3">
        <div className="flex items-center gap-6">
          <Link href="/" aria-label="FixTree home">
            <Logo />
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-1 text-sm font-medium sm:flex">
            <Link href="/problems" className="rounded-md px-3 py-2 text-muted hover:text-ink">
              Problems
            </Link>
            <Link href="/guidelines" className="rounded-md px-3 py-2 text-muted hover:text-ink">
              Guidelines
            </Link>
            {viewer.profile?.role === "admin" ? (
              <Link href="/admin" className="rounded-md px-3 py-2 text-muted hover:text-ink">
                Admin
              </Link>
            ) : null}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          {signedIn ? (
            <>
              <Link href="/problems/new" className="btn btn-primary btn-sm">
                Post a problem
              </Link>
              <form action={signOutAction} className="hidden sm:block">
                <button type="submit" className="btn btn-sm" title={viewer.profile?.handle}>
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/problems/new" className="btn btn-sm hidden sm:inline-flex">
                Post a problem
              </Link>
              <Link href="/login" className="btn btn-primary btn-sm">
                Sign in
              </Link>
            </>
          )}
        </div>
      </div>
      <nav aria-label="Mobile" className="wrap flex gap-4 pb-3 text-sm font-medium sm:hidden">
        <Link href="/problems" className="text-muted hover:text-ink">
          Problems
        </Link>
        <Link href="/guidelines" className="text-muted hover:text-ink">
          Guidelines
        </Link>
        {viewer.profile?.role === "admin" ? (
          <Link href="/admin" className="text-muted hover:text-ink">
            Admin
          </Link>
        ) : null}
      </nav>
    </header>
  );
}
