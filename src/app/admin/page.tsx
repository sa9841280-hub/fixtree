import type { Metadata } from "next";
import Link from "next/link";
import { resolveReport, setProblemStatus } from "@/lib/actions";
import { getViewer } from "@/lib/auth";
import { listHiddenProblems, listOpenReports } from "@/lib/data";
import { formatRelative } from "@/lib/format";
import { isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Moderation",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const viewer = await getViewer();

  if (!viewer.actor) {
    return (
      <div className="wrap max-w-2xl py-16 text-center">
        <h1 className="text-2xl font-bold">Moderation</h1>
        <p className="mt-2 text-sm text-muted">Sign in with an admin account to see this page.</p>
        <Link href="/login" className="btn btn-primary mt-5">
          Sign in
        </Link>
      </div>
    );
  }

  if (viewer.actor.role !== "admin") {
    return (
      <div className="wrap max-w-2xl py-16 text-center">
        <h1 className="text-2xl font-bold">Admins only</h1>
        <p className="mt-2 text-sm text-muted">
          Your account is not an admin. Ask the project owner to set your role in the database.
        </p>
        <Link href="/problems" className="btn mt-5">
          Back to problems
        </Link>
      </div>
    );
  }

  const [reports, hidden] = await Promise.all([listOpenReports(), listHiddenProblems()]);

  return (
    <div className="wrap max-w-4xl py-8 sm:py-12">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Moderation</h1>
      <p className="mt-2 text-sm text-muted">
        Open reports and hidden problems. Actions use your session and row level security.
      </p>

      {!isSupabaseConfigured() ? (
        <p className="mt-4 rounded-lg border border-warn/30 bg-warn-soft px-3 py-2 text-sm text-warn">
          Demo mode has no database, so the queue is empty.
        </p>
      ) : null}

      <section className="mt-8" aria-labelledby="reports">
        <h2 id="reports" className="text-lg font-bold">
          Open reports ({reports.length})
        </h2>

        {reports.length === 0 ? (
          <p className="card mt-3 p-4 text-sm text-muted">No open reports.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {reports.map((report) => (
              <li key={report.id} className="card p-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                  <span className="chip border-danger/30 bg-danger-soft text-danger">
                    {report.reason}
                  </span>
                  <span>{report.targetKind === "fix" ? "Fix" : "Problem"}</span>
                  <span>{formatRelative(report.createdAt)}</span>
                  <span>by {report.reporterName}</span>
                </div>
                <p className="mt-2 text-sm font-semibold">{report.targetTitle ?? "Removed content"}</p>
                {report.details ? <p className="mt-1 text-sm text-muted">{report.details}</p> : null}

                <div className="mt-3 flex flex-wrap gap-2">
                  {report.problemId ? (
                    <Link href={`/problems/${report.problemId}`} className="btn btn-sm">
                      Open problem
                    </Link>
                  ) : null}
                  <form action={resolveReport}>
                    <input type="hidden" name="reportId" value={report.id} />
                    <input type="hidden" name="status" value="resolved" />
                    <button type="submit" className="btn btn-sm">
                      Mark handled
                    </button>
                  </form>
                  <form action={resolveReport}>
                    <input type="hidden" name="reportId" value={report.id} />
                    <input type="hidden" name="status" value="dismissed" />
                    <button type="submit" className="btn btn-sm">
                      Dismiss
                    </button>
                  </form>
                  {report.problemId ? (
                    <form action={setProblemStatus}>
                      <input type="hidden" name="problemId" value={report.problemId} />
                      <input type="hidden" name="status" value="hidden" />
                      <button type="submit" className="btn btn-sm border-danger/50 text-danger">
                        Hide problem
                      </button>
                    </form>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10" aria-labelledby="hidden">
        <h2 id="hidden" className="text-lg font-bold">
          Hidden problems ({hidden.length})
        </h2>
        {hidden.length === 0 ? (
          <p className="card mt-3 p-4 text-sm text-muted">Nothing is hidden.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {hidden.map((problem) => (
              <li key={problem.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{problem.title}</p>
                  <p className="text-xs text-muted">Hidden {formatRelative(problem.updatedAt)}</p>
                </div>
                <form action={setProblemStatus}>
                  <input type="hidden" name="problemId" value={problem.id} />
                  <input type="hidden" name="status" value="open" />
                  <button type="submit" className="btn btn-sm">
                    Unhide
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10 card p-4 text-xs leading-relaxed text-muted">
        <h2 className="text-sm font-semibold text-ink">Make another account an admin</h2>
        <p className="mt-1">
          Run this in the Supabase SQL editor, then reload the site:
        </p>
        <pre className="mt-2 overflow-x-auto rounded-lg bg-raised p-3 font-mono text-xs text-ink">
          update profiles set role = &apos;admin&apos; where handle = &apos;your-handle&apos;;
        </pre>
      </section>
    </div>
  );
}
