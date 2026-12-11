import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap flex flex-col items-center py-20 text-center">
      <p className="text-sm font-semibold uppercase tracking-widest text-brand">404</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">This page is not here</h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
        The problem may be hidden, removed, or the link is wrong.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/problems" className="btn btn-primary">
          Browse problems
        </Link>
        <Link href="/" className="btn">
          Go home
        </Link>
      </div>
    </div>
  );
}
