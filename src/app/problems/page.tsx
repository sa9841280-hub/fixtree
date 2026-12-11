import type { Metadata } from "next";
import Link from "next/link";
import { Disclaimer } from "@/components/disclaimer";
import { ProblemCard } from "@/components/problem-card";
import { SearchBox } from "@/components/search-box";
import { listProblems } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/env";
import type { Topic } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Browse problems",
  description:
    "Search solved and open problems in coding and electronics. Fixes are ranked by real results, with failed attempts shown too.",
  alternates: { canonical: "/problems" },
};

type SearchParams = Promise<{ q?: string; topic?: string; sort?: string }>;

export default async function ProblemsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = (params.q ?? "").slice(0, 120);
  const topic: Topic | "all" =
    params.topic === "coding" || params.topic === "electronics" ? params.topic : "all";
  const sort = params.sort === "new" || params.sort === "discussed" ? params.sort : "top";

  const summaries = await listProblems({ q, topic, sort, limit: 50 });

  const filterHref = (next: { topic?: Topic | "all"; sort?: string }) => {
    const search = new URLSearchParams();
    if (q) search.set("q", q);
    const nextTopic = next.topic ?? topic;
    const nextSort = next.sort ?? sort;
    if (nextTopic !== "all") search.set("topic", nextTopic);
    if (nextSort !== "top") search.set("sort", nextSort);
    const query = search.toString();
    return query ? `/problems?${query}` : "/problems";
  };

  return (
    <div className="wrap py-8 sm:py-12">
      <div className="max-w-2xl">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Browse problems</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
          Search first. If someone already solved it, you save time. If not, post it and get fixes
          with real results.
        </p>
      </div>

      <div className="mt-6 max-w-2xl">
        <SearchBox initialQuery={q} />
      </div>

      {!isSupabaseConfigured() ? (
        <p className="mt-4 rounded-lg border border-warn/30 bg-warn-soft px-3 py-2 text-sm text-warn">
          Demo mode: these 15 problems are sample data, shown read only.
        </p>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center gap-2" aria-label="Filters">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted">Topic</span>
        {(["all", "coding", "electronics"] as const).map((value) => (
          <Link
            key={value}
            href={filterHref({ topic: value })}
            aria-current={topic === value ? "page" : undefined}
            className={`chip ${
              topic === value ? "border-brand/40 bg-brand-soft text-brand" : "hover:text-ink"
            }`}
          >
            {value === "all" ? "All" : value === "coding" ? "Coding" : "Electronics"}
          </Link>
        ))}

        <span className="ml-2 text-xs font-semibold uppercase tracking-wide text-muted">Sort</span>
        {[
          { value: "top", label: "Best results" },
          { value: "new", label: "Newest" },
          { value: "discussed", label: "Most votes" },
        ].map((option) => (
          <Link
            key={option.value}
            href={filterHref({ sort: option.value })}
            aria-current={sort === option.value ? "page" : undefined}
            className={`chip ${
              sort === option.value ? "border-brand/40 bg-brand-soft text-brand" : "hover:text-ink"
            }`}
          >
            {option.label}
          </Link>
        ))}
      </div>

      <p className="mt-5 text-sm text-muted" role="status">
        {summaries.length} {summaries.length === 1 ? "problem" : "problems"}
        {q ? (
          <>
            {" "}
            for <span className="font-medium text-ink">“{q}”</span> ·{" "}
            <Link href={filterHref({})} className="link">
              Clear search
            </Link>
          </>
        ) : null}
      </p>

      {summaries.length === 0 ? (
        <div className="card mt-4 p-6 text-center sm:p-10">
          <h2 className="text-lg font-semibold">No problem matches yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            Post it. FixTree shows similar problems while you type, so you can still check for a
            duplicate.
          </p>
          <Link href="/problems/new" className="btn btn-primary mt-5">
            Post a problem
          </Link>
        </div>
      ) : (
        <ul className="mt-4 grid gap-4 lg:grid-cols-2">
          {summaries.map((summary) => (
            <li key={summary.problem.id}>
              <ProblemCard summary={summary} />
            </li>
          ))}
        </ul>
      )}

      <div className="mt-10">
        <Disclaimer />
      </div>
    </div>
  );
}
