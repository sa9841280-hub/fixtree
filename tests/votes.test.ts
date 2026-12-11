import { describe, expect, it } from "vitest";
import { applyVote, findMyVote, scoreVotes } from "@/lib/ranking";
import { voteInputSchema } from "@/lib/validation";
import { makeVote } from "./helpers";

describe("applyVote", () => {
  it("keeps one vote per user per fix", () => {
    const first = makeVote({ fixId: "fix-1", userId: "user-a", worked: false });
    const changed = makeVote({ fixId: "fix-1", userId: "user-a", worked: true });
    const votes = applyVote([first], changed);
    expect(votes).toHaveLength(1);
    expect(votes[0].worked).toBe(true);
  });

  it("keeps separate users and separate fixes", () => {
    const votes = applyVote(
      [
        makeVote({ fixId: "fix-1", userId: "user-a" }),
        makeVote({ fixId: "fix-1", userId: "user-b" }),
      ],
      makeVote({ fixId: "fix-2", userId: "user-a" }),
    );
    expect(votes).toHaveLength(3);
  });

  it("does not change ranking after a repeated vote", () => {
    const first = makeVote({ fixId: "fix-1", userId: "user-a", worked: false });
    const before = scoreVotes([first], null);
    const after = scoreVotes(applyVote([first], { ...first, worked: true }), null);
    expect(before.total).toBe(1);
    expect(after.total).toBe(1);
    expect(after.worked).toBe(1);
  });
});

describe("findMyVote", () => {
  const votes = [makeVote({ fixId: "fix-1", userId: "user-a" })];

  it("finds the viewer vote", () => {
    expect(findMyVote(votes, "fix-1", "user-a")?.userId).toBe("user-a");
  });

  it("returns null for guests and other fixes", () => {
    expect(findMyVote(votes, "fix-1", null)).toBeNull();
    expect(findMyVote(votes, "fix-2", "user-a")).toBeNull();
  });
});

describe("voteInputSchema", () => {
  const fixId = "4a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";

  it("accepts a valid vote", () => {
    const parsed = voteInputSchema.safeParse({
      fixId,
      worked: true,
      setup: { os: "Windows 11", board: "", version: "1.2" },
      note: "Worked after a restart.",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.setup.board).toBeNull();
      expect(parsed.data.setup.os).toBe("Windows 11");
    }
  });

  it("rejects a bad fix id and a long note", () => {
    expect(
      voteInputSchema.safeParse({
        fixId: "not-a-uuid",
        worked: true,
        setup: {},
      }).success,
    ).toBe(false);
    expect(
      voteInputSchema.safeParse({
        fixId,
        worked: false,
        setup: {},
        note: "x".repeat(501),
      }).success,
    ).toBe(false);
  });
});
