export type Topic = "coding" | "electronics";
export type Role = "user" | "admin";
export type ProblemStatus = "open" | "solved" | "hidden";
export type ReportStatus = "open" | "resolved" | "dismissed";

export interface Setup {
  os: string | null;
  board: string | null;
  version: string | null;
}

export interface Profile {
  id: string;
  handle: string;
  displayName: string;
  avatarUrl: string | null;
  role: Role;
}

export interface Problem {
  id: string;
  authorId: string;
  title: string;
  details: string;
  topic: Topic;
  setup: Setup;
  tags: string[];
  status: ProblemStatus;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Fix {
  id: string;
  problemId: string;
  authorId: string;
  /** null for a top-level fix, set for a follow-up branch. */
  parentFixId: string | null;
  title: string;
  steps: string[];
  isDemo: boolean;
  createdAt: string;
}

export interface Vote {
  fixId: string;
  userId: string;
  worked: boolean;
  setup: Setup;
  note: string | null;
  createdAt: string;
}

export interface Report {
  id: string;
  reporterId: string;
  problemId: string | null;
  fixId: string | null;
  reason: string;
  details: string | null;
  status: ReportStatus;
  createdAt: string;
}

export interface FixScore {
  worked: number;
  failed: number;
  total: number;
  /** Votes that match the viewer setup. */
  matchedTotal: number;
  matchedWorked: number;
  successRate: number;
  score: number;
  /** "setup" when the score uses the viewer setup, "all" otherwise. */
  scope: "setup" | "all";
}

export interface RankedFix {
  fix: Fix;
  stats: FixScore;
}

export interface ProblemSummary {
  problem: Problem;
  fixCount: number;
  voteCount: number;
  successRate: number;
  topFixTitle: string | null;
}
