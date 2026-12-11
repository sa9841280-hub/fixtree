import Link from "next/link";
import { Disclaimer } from "@/components/disclaimer";
import { ProblemCard } from "@/components/problem-card";
import { SearchBox } from "@/components/search-box";
import { getRecentVoteCount, getTopicCounts, listProblems } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [summaries, counts, votes] = await Promise.all([
    listProblems({ sort: "top", limit: 4 }),
    getTopicCounts(),
    getRecentVoteCount(),
  ]);

  return (
    <div>
      {!isSupabaseConfigured() ? (
        <div className="border-b border-warn/30 bg-warn-soft px-4 py-2 text-center text-sm text-warn">
          Demo mode: 15 sample problems, read only. Connect Supabase to post and vote.
        </div>
      ) : null}

      <section className="border-b border-line bg-surface">
        <div className="wrap py-12 sm:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand">
              Coding and electronics
            </p>
            <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
              Fixes that worked, <span className="text-brand">for your setup</span>.
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
              FixTree ranks fixes by real results. One lucky vote cannot beat fifty. See how each
              fix worked for people with your OS, board and version — and see what failed, so you
              do not repeat it.
            </p>

            <div className="mx-auto mt-7 max-w-xl">
              <SearchBox />
              <p className="mt-2 text-xs text-muted">
                Search first. FixTree shows similar problems before you post a new one.
              </p>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link href="/problems/new" className="btn btn-primary">
                Post a problem
              </Link>
              <Link href="/problems" className="btn">
                Browse problems
              </Link>
            </div>
          </div>

          <dl className="mx-auto mt-12 grid max-w-2xl grid-cols-3 gap-3 text-center">
            <div className="rounded-xl border border-line bg-canvas px-2 py-3">
              <dt className="order-2 text-xs text-muted">Problems</dt>
              <dd className="text-xl font-bold sm:text-2xl">{counts.coding + counts.electronics}</dd>
            </div>
            <div className="rounded-xl border border-line bg-canvas px-2 py-3">
              <dt className="order-2 text-xs text-muted">Result votes</dt>
              <dd className="text-xl font-bold sm:text-2xl">{votes}</dd>
            </div>
            <div className="rounded-xl border border-line bg-canvas px-2 py-3">
              <dt className="order-2 text-xs text-muted">Topics</dt>
              <dd className="text-xl font-bold sm:text-2xl">2</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="wrap py-10 sm:py-14" aria-labelledby="how">
        <h2 id="how" className="text-xl font-bold sm:text-2xl">
          How it works
        </h2>
        <ol className="mt-5 grid gap-4 sm:grid-cols-3">
          {[
            {
              title: "1. Describe the problem",
              body: "Add your OS, board and version. The site searches for similar problems before you post.",
            },
            {
              title: "2. Try a proven fix",
              body: "Fixes are ranked by the Wilson lower bound, so small samples cannot win by luck.",
            },
            {
              title: "3. Vote with your setup",
              body: "Mark Worked or Failed and add a short note. One vote per user per fix.",
            },
          ].map((step) => (
            <li key={step.title} className="card p-4 sm:p-5">
              <h3 className="text-base font-semibold">{step.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="wrap pb-10" aria-labelledby="topics">
        <h2 id="topics" className="text-xl font-bold sm:text-2xl">
          Start with a topic
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Link
            href="/problems?topic=coding"
            className="card group flex items-center justify-between gap-4 p-5 hover:border-brand"
          >
            <div>
              <p className="text-lg font-semibold">Coding</p>
              <p className="mt-1 text-sm text-muted">
                Builds, frameworks, databases, tooling. {counts.coding} problems.
              </p>
            </div>
            <span aria-hidden="true" className="text-2xl text-brand">
              →
            </span>
          </Link>
          <Link
            href="/problems?topic=electronics"
            className="card group flex items-center justify-between gap-4 p-5 hover:border-brand"
          >
            <div>
              <p className="text-lg font-semibold">Electronics</p>
              <p className="mt-1 text-sm text-muted">
                Power, wiring, boards and instruments. {counts.electronics} problems.
              </p>
            </div>
            <span aria-hidden="true" className="text-2xl text-brand">
              →
            </span>
          </Link>
        </div>
      </section>

      <section className="wrap pb-10" aria-labelledby="best">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 id="best" className="text-xl font-bold sm:text-2xl">
              Best success rates
            </h2>
            <p className="mt-1 text-sm text-muted">Problems where a fix keeps working.</p>
          </div>
          <Link href="/problems" className="link shrink-0 text-sm">
            All problems
          </Link>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {summaries.map((summary) => (
            <ProblemCard key={summary.problem.id} summary={summary} />
          ))}
        </div>
      </section>

      <div className="wrap pb-4">
        <Disclaimer />
      </div>
    </div>
  );
}
