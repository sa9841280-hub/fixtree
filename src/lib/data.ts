import "server-only";
import { isSupabaseConfigured } from "./env";
import { createSupabaseServerClient } from "./supabase/server";
import { demoFixes, demoProblemById, demoProblems, demoProfileById, demoProfiles, demoVotes } from "./demo-data";
import { rankFixes, groupVotesByFix } from "./ranking";
import { findSimilarIn, tokenize } from "./similar";
import type { Fix, Problem, ProblemStatus, ProblemSummary, Profile, Report, Role, Setup, Topic, Vote } from "./types";

/* ------------------------------- row mappers ------------------------------ */

interface ProfileRow {
  id: string;
  handle: string;
  display_name: string;
  avatar_url: string | null;
  role: string;
}

interface ProblemRow {
  id: string;
  author_id: string;
  title: string;
  details: string;
  topic: string;
  os: string | null;
  board: string | null;
  version: string | null;
  tags: string[] | null;
  status: string;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

interface FixRow {
  id: string;
  problem_id: string;
  author_id: string;
  parent_fix_id: string | null;
  title: string;
  steps: string[];
  is_demo: boolean;
  created_at: string;
}

interface VoteRow {
  fix_id: string;
  user_id: string;
  worked: boolean;
  setup_os: string | null;
  setup_board: string | null;
  setup_version: string | null;
  note: string | null;
  created_at: string;
}

function toProfile(row: Partial<ProfileRow> | null | undefined): Profile {
  return {
    id: row?.id ?? "unknown",
    handle: row?.handle ?? "unknown",
    displayName: row?.display_name ?? "Unknown",
    avatarUrl: row?.avatar_url ?? null,
    role: (row?.role === "admin" ? "admin" : "user") as Role,
  };
}

function toProblem(row: ProblemRow): Problem {
  return {
    id: row.id,
    authorId: row.author_id,
    title: row.title,
    details: row.details,
    topic: (row.topic === "electronics" ? "electronics" : "coding") as Topic,
    setup: { os: row.os, board: row.board, version: row.version } satisfies Setup,
    tags: row.tags ?? [],
    status: (["open", "solved", "hidden"].includes(row.status) ? row.status : "open") as ProblemStatus,
    isDemo: row.is_demo,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toFix(row: FixRow): Fix {
  return {
    id: row.id,
    problemId: row.problem_id,
    authorId: row.author_id,
    parentFixId: row.parent_fix_id,
    title: row.title,
    steps: row.steps ?? [],
    isDemo: row.is_demo,
    createdAt: row.created_at,
  };
}

function toVote(row: VoteRow): Vote {
  return {
    fixId: row.fix_id,
    userId: row.user_id,
    worked: row.worked,
    setup: { os: row.setup_os, board: row.setup_board, version: row.setup_version },
    note: row.note,
    createdAt: row.created_at,
  };
}

/* --------------------------------- helpers -------------------------------- */

export function summarize(problem: Problem, fixes: Fix[], votes: Vote[]): ProblemSummary {
  const fixIds = new Set(fixes.map((fix) => fix.id));
  const problemVotes = votes.filter((vote) => fixIds.has(vote.fixId));
  const worked = problemVotes.filter((vote) => vote.worked).length;
  const ranked = rankFixes(fixes.filter((fix) => fix.parentFixId === null), groupVotesByFix(problemVotes), null);
  return {
    problem,
    fixCount: fixes.length,
    voteCount: problemVotes.length,
    successRate: problemVotes.length === 0 ? 0 : worked / problemVotes.length,
    topFixTitle: ranked[0]?.fix.title ?? null,
  };
}

function demoBundle(problem: Problem) {
  const fixes = demoFixes.filter((fix) => fix.problemId === problem.id);
  const fixIds = new Set(fixes.map((fix) => fix.id));
  const authorNames: Record<string, string> = {};
  for (const profile of demoProfiles) authorNames[profile.id] = profile.displayName;
  return {
    problem,
    author: demoProfileById(problem.authorId) ?? demoProfiles[0],
    fixes,
    votes: demoVotes.filter((vote) => fixIds.has(vote.fixId)),
    authorNames,
  };
}

function matchesQuery(problem: Problem, query: string): boolean {
  const tokens = tokenize(query);
  if (tokens.length === 0) return true;
  const haystack = `${problem.title} ${problem.details} ${problem.tags.join(" ")}`.toLowerCase();
  return tokens.every((token) => haystack.includes(token));
}

/* -------------------------------- queries --------------------------------- */

export interface ListOptions {
  q?: string;
  topic?: Topic | "all";
  sort?: "top" | "new" | "discussed";
  limit?: number;
}

export async function listProblems(options: ListOptions = {}): Promise<ProblemSummary[]> {
  const { q = "", topic = "all", sort = "top", limit = 30 } = options;

  if (!isSupabaseConfigured()) {
    let problems = demoProblems.filter((problem) => problem.status !== "hidden");
    if (topic !== "all") problems = problems.filter((problem) => problem.topic === topic);
    if (q.trim()) problems = problems.filter((problem) => matchesQuery(problem, q));

    const summaries = problems.map((problem) => {
      const bundle = demoBundle(problem);
      return summarize(problem, bundle.fixes, bundle.votes);
    });

    summaries.sort((a, b) => {
      if (sort === "new") return b.problem.createdAt.localeCompare(a.problem.createdAt);
      if (sort === "discussed") return b.voteCount - a.voteCount;
      return b.successRate - a.successRate || b.voteCount - a.voteCount;
    });
    return summaries.slice(0, limit);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  let request = supabase
    .from("problems")
    .select(
      "*, author:profiles(id,handle,display_name,avatar_url,role), fixes(id,title,parent_fix_id,created_at,fix_votes(fix_id,worked))",
    )
    .neq("status", "hidden")
    .limit(300);

  if (topic !== "all") request = request.eq("topic", topic);
  if (q.trim()) request = request.textSearch("search_vector", tokenize(q).join(" "), { type: "websearch" });
  request = request.order("created_at", { ascending: false });

  const { data, error } = await request;
  if (error || !data) {
    console.error("listProblems failed:", error?.message);
    return [];
  }

  const summaries: ProblemSummary[] = [];
  for (const row of data as unknown as (ProblemRow & {
    fixes: { id: string; title: string; parent_fix_id: string | null; created_at: string; fix_votes: { fix_id: string; worked: boolean }[] }[];
  })[]) {
    const problem = toProblem(row);
    const fixes = row.fixes ?? [];
    const votes = fixes.flatMap((fix) =>
      (fix.fix_votes ?? []).map((vote) => ({
        fixId: vote.fix_id,
        userId: "",
        worked: vote.worked,
        setup: { os: null, board: null, version: null },
        note: null,
        createdAt: "",
      })) as Vote[],
    );
    summaries.push(summarize(problem, toFixList(fixes), votes));
  }

  summaries.sort((a, b) => {
    if (sort === "new") return b.problem.createdAt.localeCompare(a.problem.createdAt);
    if (sort === "discussed") return b.voteCount - a.voteCount;
    return b.successRate - a.successRate || b.voteCount - a.voteCount;
  });
  return summaries.slice(0, limit);
}

function toFixList(rows: { id: string; title: string; parent_fix_id: string | null; created_at: string }[]): Fix[] {
  return rows.map((row) => ({
    id: row.id,
    problemId: "",
    authorId: "",
    parentFixId: row.parent_fix_id,
    title: row.title,
    steps: [],
    isDemo: false,
    createdAt: row.created_at,
  }));
}

export interface ProblemBundle {
  problem: Problem;
  author: Profile;
  fixes: Fix[];
  votes: Vote[];
  authorNames: Record<string, string>;
}

export async function getProblem(id: string): Promise<ProblemBundle | null> {
  if (!isSupabaseConfigured()) {
    const problem = demoProblemById(id);
    if (!problem) return null;
    return demoBundle(problem);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data: row, error } = await supabase
    .from("problems")
    .select("*, author:profiles(id,handle,display_name,avatar_url,role)")
    .eq("id", id)
    .maybeSingle();

  if (error || !row) return null;

  const { data: fixRows } = await supabase
    .from("fixes")
    .select("*, author:profiles(display_name,handle)")
    .eq("problem_id", id)
    .order("created_at", { ascending: true });

  const authorNames: Record<string, string> = {};
  for (const row of (fixRows ?? []) as unknown as (FixRow & {
    author: { display_name: string; handle: string } | null;
  })[]) {
    authorNames[row.author_id] = row.author?.display_name ?? row.author?.handle ?? "A FixTree member";
  }
  const fixes = ((fixRows ?? []) as unknown as FixRow[]).map(toFix);
  let votes: Vote[] = [];
  if (fixes.length > 0) {
    const { data: voteRows } = await supabase
      .from("fix_votes")
      .select("*")
      .in("fix_id", fixes.map((fix) => fix.id));
    votes = ((voteRows ?? []) as VoteRow[]).map(toVote);
  }

  const problemRow = row as unknown as ProblemRow & { author: ProfileRow | null };
  return {
    problem: toProblem(problemRow),
    author: toProfile(problemRow.author),
    fixes,
    votes,
    authorNames,
  };
}

/** Problems that look like this one. Used before someone posts a duplicate. */
export async function getSimilarProblems(
  source: { title: string; details?: string },
  options: { limit?: number; excludeId?: string } = {},
): Promise<ProblemSummary[]> {
  if (!source.title.trim()) return [];

  if (!isSupabaseConfigured()) {
    const problems = findSimilarIn(demoProblems, source, options);
    return problems.map((problem) => {
      const bundle = demoBundle(problem);
      return summarize(problem, bundle.fixes, bundle.votes);
    });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const tokens = tokenize(source.title).slice(0, 6);
  if (tokens.length === 0) return [];
  const { data } = await supabase
    .from("problems")
    .select("id, author_id, title, details, topic, os, board, version, tags, status, is_demo, created_at, updated_at")
    .neq("status", "hidden")
    .textSearch("search_vector", tokens.join(" | "), { type: "websearch" })
    .limit(40);

  const problems = ((data ?? []) as ProblemRow[]).map(toProblem);
  return findSimilarIn(problems, source, options).map((problem) => summarize(problem, [], []));
}

export async function getTopicCounts(): Promise<Record<Topic, number>> {
  if (!isSupabaseConfigured()) {
    return {
      coding: demoProblems.filter((problem) => problem.topic === "coding").length,
      electronics: demoProblems.filter((problem) => problem.topic === "electronics").length,
    };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { coding: 0, electronics: 0 };
  const { data } = await supabase.from("problems").select("topic").neq("status", "hidden");
  const rows = (data ?? []) as { topic: string }[];
  return {
    coding: rows.filter((row) => row.topic === "coding").length,
    electronics: rows.filter((row) => row.topic === "electronics").length,
  };
}

export async function getRecentVoteCount(): Promise<number> {
  if (!isSupabaseConfigured()) return demoVotes.length;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return 0;
  const { count } = await supabase.from("fix_votes").select("fix_id", { count: "exact", head: true });
  return count ?? 0;
}

/* ---------------------------- admin moderation ---------------------------- */

export interface AdminReport extends Report {
  reporterName: string;
  targetTitle: string | null;
  targetKind: "problem" | "fix";
}

export async function listOpenReports(): Promise<AdminReport[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("reports")
    .select("*, reporter:profiles(handle,display_name)")
    .eq("status", "open")
    .order("created_at", { ascending: true })
    .limit(100);

  const rows = (data ?? []) as unknown as (Report & {
    reporter: { handle: string; display_name: string } | null;
  })[];

  const problemsToLoad = rows.map((row) => row.problemId).filter(Boolean) as string[];
  const fixesToLoad = rows.map((row) => row.fixId).filter(Boolean) as string[];

  const problemTitles = new Map<string, string>();
  if (problemsToLoad.length > 0) {
    const { data: problems } = await supabase.from("problems").select("id,title").in("id", problemsToLoad);
    for (const problem of (problems ?? []) as { id: string; title: string }[]) {
      problemTitles.set(problem.id, problem.title);
    }
  }
  if (fixesToLoad.length > 0) {
    const { data: fixes } = await supabase.from("fixes").select("id,title").in("id", fixesToLoad);
    for (const fix of (fixes ?? []) as { id: string; title: string }[]) {
      if (fix.title) problemTitles.set(fix.id, fix.title);
    }
  }

  return rows.map((row) => ({
    ...row,
    reporterName: row.reporter?.display_name ?? "Unknown",
    targetTitle: problemTitles.get(row.problemId ?? row.fixId ?? "") ?? null,
    targetKind: row.fixId ? "fix" : "problem",
  }));
}

export async function listHiddenProblems(): Promise<Problem[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from("problems")
    .select("*")
    .eq("status", "hidden")
    .order("updated_at", { ascending: false })
    .limit(50);
  return ((data ?? []) as ProblemRow[]).map(toProblem);
}
