import type { Fix, Vote } from "@/lib/types";

let counter = 0;

export function makeFix(overrides: Partial<Fix> = {}): Fix {
  counter += 1;
  return {
    id: `fix-${counter}`,
    problemId: "problem-1",
    authorId: "user-1",
    parentFixId: null,
    title: `Fix ${counter}`,
    steps: ["Do the thing."],
    isDemo: false,
    createdAt: new Date(Date.UTC(2026, 0, counter)).toISOString(),
    ...overrides,
  };
}

export function makeVote(overrides: Partial<Vote> = {}): Vote {
  return {
    fixId: "fix-1",
    userId: `user-${Math.random().toString(36).slice(2, 8)}`,
    worked: true,
    setup: { os: "Windows 11", board: "Arduino Uno", version: "22.04" },
    note: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

/** Make `worked` successes and `failed` failures for one fix. */
export function makeVotes(
  fixId: string,
  worked: number,
  failed: number,
  setup: Vote["setup"] = { os: "Windows 11", board: null, version: null },
): Vote[] {
  const votes: Vote[] = [];
  for (let i = 0; i < worked + failed; i += 1) {
    votes.push(
      makeVote({
        fixId,
        userId: `${fixId}-voter-${i}`,
        worked: i < worked,
        setup,
      }),
    );
  }
  return votes;
}
