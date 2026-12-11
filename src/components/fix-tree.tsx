import Link from "next/link";
import { FixForm } from "@/components/fix-form";
import { ReportForm } from "@/components/report-form";
import { VoteForm } from "@/components/vote-form";
import { formatPercent, formatRelative, setupLine } from "@/lib/format";
import { findMyVote, groupVotesByFix, rankFixes } from "@/lib/ranking";
import type { Fix, FixScore, Setup, Vote } from "@/lib/types";

export interface FixTreeProps {
  problemId: string;
  fixes: Fix[];
  votes: Vote[];
  viewerSetup: Setup;
  viewerId: string | null;
  canPost: boolean;
  demo: boolean;
  authorNames: Record<string, string>;
}

function ScopeNote({ stats }: { stats: FixScore }) {
  if (stats.total === 0) {
    return <span>No votes yet. Be the first to test it.</span>;
  }
  if (stats.scope === "setup") {
    return (
      <span>
        {stats.total} {stats.total === 1 ? "vote" : "votes"} from your setup
        {stats.matchedTotal > stats.total
          ? ` (${stats.matchedTotal} matched in total)`
          : ""}
      </span>
    );
  }
  if (stats.matchedTotal > 0) {
    return (
      <span>
        Only {stats.matchedTotal} {stats.matchedTotal === 1 ? "vote" : "votes"} for your setup.
        Using all {stats.total} votes.
      </span>
    );
  }
  return (
    <span>
      All {stats.total} {stats.total === 1 ? "vote" : "votes"}. No votes for your setup yet.
    </span>
  );
}

function FixBody({
  fix,
  stats,
  problemId,
  viewerSetup,
  viewerId,
  votes,
  canPost,
  demo,
  depth,
  authorNames,
}: {
  fix: Fix;
  stats: FixScore;
  problemId: string;
  viewerSetup: Setup;
  viewerId: string | null;
  votes: Vote[];
  canPost: boolean;
  demo: boolean;
  depth: number;
  authorNames: Record<string, string>;
}) {
  const myVote = findMyVote(votes, fix.id, viewerId);
  const isOwn = Boolean(viewerId && fix.authorId === viewerId);

  return (
    <article
      id={`fix-${fix.id}`}
      className={`card overflow-hidden ${depth > 0 ? "bg-surface/60" : ""}`}
      aria-labelledby={`fix-title-${fix.id}`}
    >
      <header className="border-b border-line px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {stats.scope === "setup" && stats.total > 0 ? (
            <span className="chip border-brand/40 bg-brand-soft text-brand">Your setup</span>
          ) : null}
          {stats.failed > 0 && stats.worked === 0 ? (
            <span className="chip border-danger/30 bg-danger-soft text-danger">Did not work</span>
          ) : null}
          {stats.score > 0 && stats.score >= 0.7 ? (
            <span className="chip border-brand/40 bg-brand-soft text-brand">Strong result</span>
          ) : null}
          {fix.isDemo ? <span className="chip">Demo</span> : null}
          <span className="text-muted">{formatRelative(fix.createdAt)}</span>
        </div>

        <h3 id={`fix-title-${fix.id}`} className="mt-1.5 text-base font-semibold leading-snug">
          {fix.title}
        </h3>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <span className="font-mono text-sm font-semibold text-ink" title="Wilson lower bound of the success rate">
            {stats.total > 0 ? formatPercent(stats.score) : "—"}{" "}
            <span className="font-sans font-normal text-muted">fair score</span>
          </span>
          <span className="text-brand">{stats.worked} worked</span>
          <span className="text-danger">{stats.failed} failed</span>
          <span className="text-muted">
            <ScopeNote stats={stats} />
          </span>
        </div>
      </header>

      <div className="px-4 py-3.5 sm:px-5">
        <ol className="space-y-2.5">
          {fix.steps.map((step, index) => (
            <li key={`${fix.id}-step-${index}`} className="flex gap-3 text-sm leading-relaxed">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[11px] font-semibold text-brand">
                {index + 1}
              </span>
              <span className="prose-body">{step}</span>
            </li>
          ))}
        </ol>

        {myVote ? (
          <p className="mt-3 text-xs text-muted">
            Your vote:{" "}
            <span className={myVote.worked ? "font-semibold text-brand" : "font-semibold text-danger"}>
              {myVote.worked ? "Worked" : "Failed"}
            </span>
            {myVote.setup.os || myVote.setup.board || myVote.setup.version
              ? ` · ${setupLine(myVote.setup)}`
              : ""}
            {myVote.note ? ` · “${myVote.note}”` : ""}
          </p>
        ) : null}

        {!demo && !canPost ? (
          <p className="mt-3 rounded-lg border border-line bg-raised px-3 py-2 text-xs text-muted">
            <Link href="/login" className="link">
              Sign in
            </Link>{" "}
            to vote with your setup.
          </p>
        ) : null}

        {!demo && canPost && isOwn ? (
          <p className="mt-3 rounded-lg border border-line bg-raised px-3 py-2 text-xs text-muted">
            This is your fix. Other people vote on it.
          </p>
        ) : null}

        {!demo && canPost && !isOwn ? (
          <VoteForm fixId={fix.id} defaultSetup={viewerSetup} myVote={myVote} />
        ) : null}

        <footer className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span>
            Fix by {fix.authorId === viewerId ? "you" : authorNames[fix.authorId] ?? "a FixTree member"}
          </span>
          <ReportForm fixId={fix.id} compact />
        </footer>
      </div>

      {canPost && !demo && depth < 3 ? (
        <div className="border-t border-line px-4 pb-4 sm:px-5">
          <FixForm problemId={problemId} parentFixId={fix.id} parentTitle={fix.title} />
        </div>
      ) : null}
    </article>
  );
}

export function FixTree({
  problemId,
  fixes,
  votes,
  viewerSetup,
  viewerId,
  canPost,
  demo,
  authorNames,
}: FixTreeProps) {
  const votesByFix = groupVotesByFix(votes);
  const roots = fixes.filter((fix) => fix.parentFixId === null);
  const childrenOf = new Map<string, Fix[]>();
  for (const fix of fixes) {
    if (!fix.parentFixId) continue;
    const list = childrenOf.get(fix.parentFixId) ?? [];
    list.push(fix);
    childrenOf.set(fix.parentFixId, list);
  }

  const ranked = rankFixes(roots, votesByFix, viewerSetup);

  if (ranked.length === 0) {
    return (
      <div className="card p-6 text-center">
        <p className="font-medium">No fixes yet</p>
        <p className="mt-1 text-sm text-muted">
          If you solved this, add the steps. The first fix helps everyone after you.
        </p>
      </div>
    );
  }

  function renderBranches(parentId: string, depth: number) {
    const children = childrenOf.get(parentId) ?? [];
    if (children.length === 0 || depth > 3) return null;
    const rankedChildren = rankFixes(children, votesByFix, viewerSetup);
    return (
      <div className="mt-3 border-l-2 border-line pl-3 sm:pl-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
          If this failed, try this next
        </p>
        <div className="mt-2 space-y-3">
          {rankedChildren.map((entry) => (
            <div key={entry.fix.id}>
              <FixBody
                fix={entry.fix}
                stats={entry.stats}
                problemId={problemId}
                viewerSetup={viewerSetup}
                viewerId={viewerId}
                votes={votes}
                canPost={canPost}
                demo={demo}
                depth={depth}
                authorNames={authorNames}
              />
              {renderBranches(entry.fix.id, depth + 1)}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <ol className="space-y-4">
      {ranked.map((entry, index) => (
        <li key={entry.fix.id}>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted">
            <span className="flex h-6 w-6 items-center justify-center rounded-full border border-line bg-surface text-[11px]">
              {index + 1}
            </span>
            {index === 0 && entry.stats.score > 0 ? "Best evidence" : `Rank ${index + 1}`}
          </div>
          <FixBody
            fix={entry.fix}
            stats={entry.stats}
            problemId={problemId}
            viewerSetup={viewerSetup}
            viewerId={viewerId}
            votes={votes}
            canPost={canPost}
            demo={demo}
            depth={0}
            authorNames={authorNames}
          />
          {renderBranches(entry.fix.id, 1)}
        </li>
      ))}
    </ol>
  );
}
