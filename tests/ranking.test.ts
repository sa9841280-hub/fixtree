import { describe, expect, it } from "vitest";
import {
  MIN_SETUP_VOTES,
  formatScore,
  rankFixes,
  scoreVotes,
  setupMatches,
  wilsonLowerBound,
} from "@/lib/ranking";
import { makeFix, makeVote, makeVotes } from "./helpers";

describe("wilsonLowerBound", () => {
  it("returns 0 for no votes", () => {
    expect(wilsonLowerBound(0, 0)).toBe(0);
  });

  it("returns 0 for zero successes", () => {
    expect(wilsonLowerBound(0, 5)).toBe(0);
  });

  it("penalises tiny samples", () => {
    expect(wilsonLowerBound(1, 1)).toBeCloseTo(0.2065, 3);
    expect(wilsonLowerBound(2, 2)).toBeCloseTo(0.3424, 3);
  });

  it("keeps a 1 vote fix far below a 50 vote fix", () => {
    const one = wilsonLowerBound(1, 1);
    const fifty = wilsonLowerBound(50, 50);
    expect(fifty).toBeCloseTo(0.9286, 3);
    expect(fifty).toBeGreaterThan(one + 0.5);
  });

  it("rises with more successes and falls with more failures", () => {
    const low = wilsonLowerBound(5, 10);
    const high = wilsonLowerBound(9, 10);
    expect(high).toBeGreaterThan(low);
    const withFailures = wilsonLowerBound(9, 20);
    expect(withFailures).toBeLessThan(high);
  });

  it("ignores impossible input", () => {
    expect(wilsonLowerBound(5, 2)).toBeLessThanOrEqual(1);
    expect(wilsonLowerBound(Number.NaN, 3)).toBe(0);
  });
});

describe("setupMatches", () => {
  it("compares only the fields the viewer gave", () => {
    const vote = makeVote({ setup: { os: "Windows 11", board: "Uno", version: null } });
    expect(setupMatches(vote, { os: "windows 11", board: null, version: null })).toBe(true);
    expect(setupMatches(vote, { os: null, board: "uno", version: null })).toBe(true);
    expect(setupMatches(vote, { os: "macOS", board: null, version: null })).toBe(false);
    expect(setupMatches(vote, { os: "Windows 11", board: "Nano", version: null })).toBe(false);
  });

  it("needs at least one viewer field", () => {
    const vote = makeVote();
    expect(setupMatches(vote, { os: null, board: null, version: null })).toBe(false);
    expect(setupMatches(vote, null)).toBe(false);
  });
});

describe("scoreVotes", () => {
  it("counts worked and failed votes", () => {
    const stats = scoreVotes(makeVotes("fix-1", 7, 3), null);
    expect(stats.total).toBe(10);
    expect(stats.worked).toBe(7);
    expect(stats.failed).toBe(3);
    expect(stats.successRate).toBeCloseTo(0.7, 5);
    expect(stats.scope).toBe("all");
  });

  it("uses matching setup votes when there are enough", () => {
    const votes = [
      ...makeVotes("fix-1", 3, 0, { os: "Windows 11", board: null, version: null }),
      ...makeVotes("fix-1", 0, 8, { os: "macOS", board: null, version: null }),
    ];
    const stats = scoreVotes(votes, { os: "Windows 11", board: null, version: null });
    expect(stats.scope).toBe("setup");
    expect(stats.total).toBe(MIN_SETUP_VOTES);
    expect(stats.worked).toBe(3);
    expect(stats.failed).toBe(0);
    expect(stats.successRate).toBe(1);
  });

  it("falls back to all votes when the setup sample is small", () => {
    const votes = [
      ...makeVotes("fix-1", 2, 0, { os: "Windows 11", board: null, version: null }),
      ...makeVotes("fix-1", 0, 6, { os: "macOS", board: null, version: null }),
    ];
    const stats = scoreVotes(votes, { os: "Windows 11", board: null, version: null });
    expect(stats.scope).toBe("all");
    expect(stats.total).toBe(8);
    expect(stats.matchedTotal).toBe(2);
  });
});

describe("rankFixes", () => {
  it("ranks a proven fix above a single lucky vote", () => {
    const lucky = makeFix({ id: "lucky", title: "One vote" });
    const proven = makeFix({ id: "proven", title: "Fifty votes" });
    const votes = [...makeVotes("lucky", 1, 0), ...makeVotes("proven", 50, 0)];
    const ranked = rankFixes([lucky, proven], group(votes));
    expect(ranked[0].fix.id).toBe("proven");
    expect(ranked[1].fix.id).toBe("lucky");
  });

  it("puts failures last and gives them a 0 score", () => {
    const failing = makeFix({ id: "failing" });
    const working = makeFix({ id: "working" });
    const ranked = rankFixes(
      [failing, working],
      group([...makeVotes("failing", 0, 4), ...makeVotes("working", 4, 0)]),
    );
    expect(ranked.map((entry) => entry.fix.id)).toEqual(["working", "failing"]);
    expect(ranked[1].stats.score).toBe(0);
  });

  it("handles fixes with no votes and keeps a stable order", () => {
    const a = makeFix({ id: "a" });
    const b = makeFix({ id: "b" });
    const ranked = rankFixes([a, b], new Map());
    expect(ranked).toHaveLength(2);
    expect(ranked[0].stats.score).toBe(0);
    expect(formatScore(ranked[0].stats.score)).toBe("0%");
  });

  it("ranks for the viewer setup", () => {
    const windowsFix = makeFix({ id: "windows" });
    const macFix = makeFix({ id: "mac" });
    // 4 votes for Windows 11 score 0.5101. 3 votes for another setup score 0.4382.
    const votes = [
      ...makeVotes("windows", 4, 0, { os: "Windows 11", board: null, version: null }),
      ...makeVotes("mac", 3, 0, { os: "macOS", board: null, version: null }),
    ];
    const ranked = rankFixes([macFix, windowsFix], group(votes), {
      os: "Windows 11",
      board: null,
      version: null,
    });
    expect(ranked[0].fix.id).toBe("windows");
    expect(ranked[0].stats.scope).toBe("setup");
    expect(ranked[1].stats.scope).toBe("all");
  });

  it("still favours strong evidence from all setups over a small setup sample", () => {
    const small = makeFix({ id: "small" });
    const large = makeFix({ id: "large" });
    const votes = [
      ...makeVotes("small", 4, 0, { os: "Windows 11", board: null, version: null }),
      ...makeVotes("large", 50, 0, { os: "macOS", board: null, version: null }),
    ];
    const ranked = rankFixes([small, large], group(votes), {
      os: "Windows 11",
      board: null,
      version: null,
    });
    expect(ranked[0].fix.id).toBe("large");
  });
});

function group(votes: ReturnType<typeof makeVote>[]) {
  const map = new Map<string, ReturnType<typeof makeVote>[]>();
  for (const vote of votes) {
    const list = map.get(vote.fixId) ?? [];
    list.push(vote);
    map.set(vote.fixId, list);
  }
  return map;
}
