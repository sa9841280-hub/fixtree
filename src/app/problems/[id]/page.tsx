import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Disclaimer } from "@/components/disclaimer";
import { FixForm } from "@/components/fix-form";
import { FixTree } from "@/components/fix-tree";
import { ReportForm } from "@/components/report-form";
import { getViewer } from "@/lib/auth";
import { getProblem } from "@/lib/data";
import { formatDate, formatPercent, setupLine, topicLabel } from "@/lib/format";
import { SITE_URL } from "@/lib/env";
import { hasSetupValues, scoreVotes } from "@/lib/ranking";
import type { Setup, Vote } from "@/lib/types";

export const dynamic = "force-dynamic";

type Params = { id: string };
type Search = { os?: string; board?: string; version?: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { id } = await params;
  const bundle = await getProblem(id);
  if (!bundle) return { title: "Problem not found" };

  const description = bundle.problem.details.replace(/\s+/g, " ").slice(0, 155);
  return {
    title: bundle.problem.title,
    description,
    alternates: { canonical: `/problems/${id}` },
    openGraph: {
      title: bundle.problem.title,
      description,
      type: "article",
      url: `${SITE_URL}/problems/${id}`,
      publishedTime: bundle.problem.createdAt,
    },
  };
}

function SetupChips({ setup }: { setup: Setup }) {
  const fields = [
    { label: "OS", value: setup.os },
    { label: "Board", value: setup.board },
    { label: "Version", value: setup.version },
  ].filter((field) => field.value);

  if (fields.length === 0) {
    return <span className="text-xs text-muted">No setup given</span>;
  }

  return (
    <ul className="flex flex-wrap gap-1.5">
      {fields.map((field) => (
        <li key={field.label} className="chip">
          <span className="text-muted">{field.label}:</span>{" "}
          <span className="font-mono text-xs text-ink">{field.value}</span>
        </li>
      ))}
    </ul>
  );
}

export default async function ProblemPage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<Search>;
}) {
  const { id } = await params;
  const search = await searchParams;
  const bundle = await getProblem(id);
  if (!bundle) notFound();

  const { problem, author, fixes, votes, authorNames } = bundle;
  const viewer = await getViewer();

  const hasCustomSetup = Boolean(search.os || search.board || search.version);
  const viewerSetup: Setup = hasCustomSetup
    ? {
        os: search.os?.trim() || null,
        board: search.board?.trim() || null,
        version: search.version?.trim() || null,
      }
    : problem.setup;

  const fixIds = new Set(fixes.map((fix) => fix.id));
  const problemVotes = votes.filter((vote) => fixIds.has(vote.fixId));
  const overall = scoreVotes(problemVotes, null);
  const failedNotes = problemVotes
    .filter((vote): vote is Vote & { note: string } => !vote.worked && Boolean(vote.note))
    .slice(0, 6);
  const fixTitleById = new Map(fixes.map((fix) => [fix.id, fix.title]));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "QAPage",
    mainEntity: {
      "@type": "Question",
      name: problem.title,
      text: problem.details,
      dateCreated: problem.createdAt,
      author: { "@type": "Person", name: author.displayName },
      suggestedAnswer: fixes
        .filter((fix) => !fix.parentFixId)
        .slice(0, 3)
        .map((fix) => ({
          "@type": "Answer",
          text: fix.steps.join(" "),
          dateCreated: fix.createdAt,
          author: { "@type": "Person", name: authorNames[fix.authorId] ?? "FixTree member" },
        })),
    },
  };

  return (
    <div className="wrap py-6 sm:py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <nav aria-label="Breadcrumb" className="text-xs text-muted">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="hover:text-ink">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href="/problems" className="hover:text-ink">
              Problems
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href={`/problems?topic=${problem.topic}`} className="hover:text-ink">
              {topicLabel(problem.topic)}
            </Link>
          </li>
        </ol>
      </nav>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
        <span className="chip border-brand/30 bg-brand-soft text-brand">
          {topicLabel(problem.topic)}
        </span>
        {problem.isDemo ? <span className="chip">Demo data</span> : null}
        {problem.status === "solved" ? (
          <span className="chip border-brand/30 bg-brand-soft text-brand">Solved</span>
        ) : null}
        <span className="text-muted">
          Asked {formatDate(problem.createdAt)} by {author.displayName}
        </span>
      </div>

      {problem.isDemo ? (
        <p className="mt-3 rounded-lg border border-warn/30 bg-warn-soft px-3 py-2 text-xs leading-relaxed text-warn">
          Demo data. This problem and its votes are sample content. Connect Supabase to post,
          vote and add fixes.
        </p>
      ) : null}

      <div className="mt-2 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-8">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
            {problem.title}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <SetupChips setup={problem.setup} />
            {problem.tags.map((tag) => (
              <Link key={tag} href={`/problems?q=${encodeURIComponent(tag)}`} className="chip hover:text-ink">
                #{tag}
              </Link>
            ))}
          </div>

          <section className="card mt-4 p-4 sm:p-5" aria-labelledby="details">
            <h2 id="details" className="text-sm font-semibold uppercase tracking-wide text-muted">
              The problem
            </h2>
            <div className="prose-body mt-2 whitespace-pre-line text-sm sm:text-base">
              {problem.details}
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
              <p className="text-xs text-muted">
                {overall.total > 0
                  ? `${overall.worked} of ${overall.total} voters say a fix worked (${formatPercent(overall.successRate)})`
                  : "No result votes yet"}
              </p>
              <ReportForm problemId={problem.id} compact />
            </div>
          </section>

          <section className="mt-8" aria-labelledby="fixes">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="fixes" className="text-xl font-bold sm:text-2xl">
                  Fixes, ranked by real results
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">
                  Fair score is the Wilson lower bound. Small samples score low, so 1 vote cannot
                  beat 50.
                </p>
              </div>
              <p className="chip">
                {hasSetupValues(viewerSetup)
                  ? `Ranked for ${setupLine(viewerSetup)}`
                  : "All setups"}
              </p>
            </div>

            <div className="mt-4">
              <FixTree
                problemId={problem.id}
                fixes={fixes}
                votes={votes}
                viewerSetup={viewerSetup}
                viewerId={viewer.user?.id ?? null}
                canPost={Boolean(viewer.user)}
                demo={!viewer.user && viewer.demo}
                authorNames={authorNames}
              />
            </div>

            {viewer.user ? (
              <FixForm problemId={problem.id} />
            ) : (
              <div className="card mt-4 p-4">
                <p className="text-sm text-muted">
                  <Link href="/login" className="link">
                    Sign in
                  </Link>{" "}
                  to add a fix, vote with your setup, or report a problem.
                </p>
              </div>
            )}
          </section>

          {failedNotes.length > 0 ? (
            <section className="mt-8" aria-labelledby="failed">
              <h2 id="failed" className="text-xl font-bold sm:text-2xl">
                What did not work
              </h2>
              <p className="mt-1 text-sm text-muted">
                Real failures, with the note the voter left. Use this list to skip dead ends.
              </p>
              <ul className="mt-3 space-y-2">
                {failedNotes.map((vote) => (
                  <li
                    key={`${vote.fixId}-${vote.userId}`}
                    className="rounded-xl border border-danger/25 bg-danger-soft/40 px-4 py-3"
                  >
                    <p className="text-sm text-ink">“{vote.note}”</p>
                    <p className="mt-1.5 text-xs text-muted">
                      On{" "}
                      <a href={`#fix-${vote.fixId}`} className="link">
                        {fixTitleById.get(vote.fixId) ?? "a fix"}
                      </a>
                      {vote.setup.os || vote.setup.board || vote.setup.version
                        ? ` · ${setupLine(vote.setup)}`
                        : ""}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <div className="mt-8">
            <Disclaimer />
          </div>
        </div>

        <aside className="space-y-4">
          <section className="card p-4" aria-labelledby="my-setup">
            <h2 id="my-setup" className="text-sm font-semibold">
              Rank for my setup
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Votes from the same OS, board and version move to the front once there are three of
              them.
            </p>
            <form method="get" action={`/problems/${problem.id}`} className="mt-3 space-y-2">
              <div>
                <label className="label" htmlFor="rank-os">
                  OS
                </label>
                <input
                  id="rank-os"
                  name="os"
                  className="input"
                  defaultValue={viewerSetup.os ?? ""}
                  placeholder="Windows 11"
                />
              </div>
              <div>
                <label className="label" htmlFor="rank-board">
                  Board
                </label>
                <input
                  id="rank-board"
                  name="board"
                  className="input"
                  defaultValue={viewerSetup.board ?? ""}
                  placeholder="ESP32 DevKit v1"
                />
              </div>
              <div>
                <label className="label" htmlFor="rank-version">
                  Version
                </label>
                <input
                  id="rank-version"
                  name="version"
                  className="input"
                  defaultValue={viewerSetup.version ?? ""}
                  placeholder="Node 22"
                />
              </div>
              <button type="submit" className="btn btn-primary w-full">
                Update ranking
              </button>
              {hasCustomSetup ? (
                <Link
                  href={`/problems/${problem.id}`}
                  className="block text-center text-xs text-muted underline underline-offset-2"
                >
                  Use the problem setup instead
                </Link>
              ) : null}
            </form>
            <p className="mt-3 border-t border-line pt-3 text-xs leading-relaxed text-muted">
              Problem setup: {setupLine(problem.setup)}
            </p>
          </section>

          <section className="card p-4" aria-labelledby="posting-rules">
            <h2 id="posting-rules" className="text-sm font-semibold">
              Before you post
            </h2>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-muted">
              <li>Search for a similar problem first.</li>
              <li>Add real steps, not “just fix it”.</li>
              <li>Add the OS, board and version you used.</li>
              <li>If a fix failed, post it as a follow-up branch.</li>
            </ul>
            <Link href="/guidelines" className="link mt-3 inline-block text-xs">
              Read the guidelines
            </Link>
          </section>

          <p className="px-1 text-xs leading-relaxed text-muted">
            FixTree is open source. Votes are public. One vote per user per fix is enforced by the
            database.
          </p>
        </aside>
      </div>
    </div>
  );
}
