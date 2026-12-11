import type { Fix, FixScore, RankedFix, Setup, Vote } from "./types";

/** 95% confidence interval. */
export const Z_95 = 1.96;

/** A setup scope needs this many votes before it replaces the global score. */
export const MIN_SETUP_VOTES = 3;

/**
 * Wilson score lower bound for a binomial proportion.
 * Gives a fair score for small samples: 1/1 scores far below 50/50.
 */
export function wilsonLowerBound(
  successes: number,
  total: number,
  z: number = Z_95,
): number {
  if (!Number.isFinite(successes) || !Number.isFinite(total)) return 0;
  const n = Math.floor(total);
  if (n <= 0) return 0;
  const s = Math.min(Math.max(Math.floor(successes), 0), n);
  const p = s / n;
  const z2 = z * z;
  const denominator = 1 + z2 / n;
  const centre = p + z2 / (2 * n);
  const margin = z * Math.sqrt((p * (1 - p) + z2 / (4 * n)) / n);
  const lower = (centre - margin) / denominator;
  return Math.max(0, Number.isFinite(lower) ? lower : 0);
}

export function emptySetup(): Setup {
  return { os: null, board: null, version: null };
}

function clean(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase();
}

export function hasSetupValues(setup: Setup | null | undefined): boolean {
  if (!setup) return false;
  return Boolean(clean(setup.os) || clean(setup.board) || clean(setup.version));
}

/**
 * True when every field the viewer gave matches the vote setup.
 * Fields the viewer left empty are ignored, never treated as a wildcard vote.
 */
export function setupMatches(vote: Vote, viewerSetup: Setup | null | undefined): boolean {
  if (!viewerSetup) return false;
  let compared = 0;
  const fields: (keyof Setup)[] = ["os", "board", "version"];
  for (const field of fields) {
    const wanted = clean(viewerSetup[field]);
    if (!wanted) continue;
    if (clean(vote.setup[field]) !== wanted) return false;
    compared += 1;
  }
  return compared > 0;
}

/**
 * Score one fix from its votes.
 * Uses matching-setup votes when there are enough of them, else all votes.
 */
export function scoreVotes(
  votes: Vote[],
  viewerSetup: Setup | null | undefined,
): FixScore {
  const all = votes ?? [];
  const matched = hasSetupValues(viewerSetup)
    ? all.filter((vote) => setupMatches(vote, viewerSetup))
    : [];
  const scope: FixScore["scope"] = matched.length >= MIN_SETUP_VOTES ? "setup" : "all";
  const scoped = scope === "setup" ? matched : all;

  let worked = 0;
  for (const vote of scoped) if (vote.worked) worked += 1;
  const total = scoped.length;
  const failed = total - worked;

  return {
    worked,
    failed,
    total,
    matchedTotal: matched.length,
    matchedWorked: matched.filter((vote) => vote.worked).length,
    successRate: total === 0 ? 0 : worked / total,
    score: wilsonLowerBound(worked, total),
    scope,
  };
}

export function groupVotesByFix(votes: Vote[]): Map<string, Vote[]> {
  const map = new Map<string, Vote[]>();
  for (const vote of votes) {
    const list = map.get(vote.fixId);
    if (list) list.push(vote);
    else map.set(vote.fixId, [vote]);
  }
  return map;
}

/**
 * Rank fixes: highest score first. Ties go to more votes, then more successes,
 * then the older fix, so the order is stable.
 */
export function rankFixes(
  fixes: Fix[],
  votesByFix: Map<string, Vote[]>,
  viewerSetup?: Setup | null,
): RankedFix[] {
  return fixes
    .map((fix) => ({ fix, stats: scoreVotes(votesByFix.get(fix.id) ?? [], viewerSetup) }))
    .sort((a, b) => {
      if (b.stats.score !== a.stats.score) return b.stats.score - a.stats.score;
      if (b.stats.total !== a.stats.total) return b.stats.total - a.stats.total;
      if (b.stats.worked !== a.stats.worked) return b.stats.worked - a.stats.worked;
      return a.fix.createdAt.localeCompare(b.fix.createdAt);
    });
}

/** One vote per user per fix: a new vote replaces the old one. */
export function applyVote(votes: Vote[], incoming: Vote): Vote[] {
  const rest = votes.filter(
    (vote) => !(vote.fixId === incoming.fixId && vote.userId === incoming.userId),
  );
  return [...rest, incoming];
}

export function findMyVote(
  votes: Vote[],
  fixId: string,
  userId: string | null,
): Vote | null {
  if (!userId) return null;
  return votes.find((vote) => vote.fixId === fixId && vote.userId === userId) ?? null;
}

export function formatScore(score: number): string {
  return `${Math.round(score * 100)}%`;
}
