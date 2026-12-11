import Link from "next/link";
import { formatPercent, formatRelative, setupLine, topicLabel } from "@/lib/format";
import type { ProblemSummary } from "@/lib/types";

export function ProblemCard({ summary }: { summary: ProblemSummary }) {
  const { problem } = summary;

  return (
    <article className="card p-4 transition-colors hover:border-line-strong sm:p-5">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="chip border-brand/30 bg-brand-soft text-brand">
          {topicLabel(problem.topic)}
        </span>
        {problem.isDemo ? <span className="chip">Demo data</span> : null}
        {problem.status === "solved" ? (
          <span className="chip border-brand/30 bg-brand-soft text-brand">Has a working fix</span>
        ) : null}
        <span className="text-muted">{formatRelative(problem.createdAt)}</span>
      </div>

      <h2 className="mt-2.5 text-base font-semibold leading-snug sm:text-lg">
        <Link href={`/problems/${problem.id}`} className="hover:underline">
          {problem.title}
        </Link>
      </h2>

      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">{problem.details}</p>

      <dl className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted">
        <div className="flex items-center gap-1">
          <dt className="sr-only">Successful votes</dt>
          <dd>
            <span className="font-semibold text-ink">
              {summary.voteCount === 0 ? "No votes yet" : formatPercent(summary.successRate)}
            </span>{" "}
            success
          </dd>
        </div>
        <div>
          <dt className="sr-only">Fix count</dt>
          <dd>
            {summary.fixCount} {summary.fixCount === 1 ? "fix" : "fixes"}
          </dd>
        </div>
        <div>
          <dt className="sr-only">Vote count</dt>
          <dd>{summary.voteCount} votes</dd>
        </div>
        <div className="min-w-0 truncate">
          <dt className="sr-only">Setup</dt>
          <dd className="truncate">{setupLine(problem.setup)}</dd>
        </div>
      </dl>
    </article>
  );
}
