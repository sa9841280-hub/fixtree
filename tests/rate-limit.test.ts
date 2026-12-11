import { describe, expect, it } from "vitest";
import { LIMITS, checkWindow, rateLimitKey } from "@/lib/rate-limit";

const now = Date.UTC(2026, 5, 1, 12, 0, 0);

describe("checkWindow", () => {
  it("allows actions under the limit", () => {
    const result = checkWindow([now - 1000, now - 2000], now, 5, 60_000);
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(3);
  });

  it("blocks at the limit and says when to retry", () => {
    const stamps = [now - 50_000, now - 40_000, now - 30_000];
    const result = checkWindow(stamps, now, 3, 60_000);
    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
    expect(result.retryAfterMs).toBe(10_000);
  });

  it("forgets old actions", () => {
    const result = checkWindow([now - 61_000, now - 70_000], now, 2, 60_000);
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(2);
  });

  it("rejects a zero limit", () => {
    expect(checkWindow([], now, 0, 60_000).allowed).toBe(false);
  });

  it("uses a one hour window for problems", () => {
    expect(LIMITS.problem.limit).toBe(5);
    expect(LIMITS.problem.windowMs).toBe(60 * 60 * 1000);
  });

  it("builds a separate key per action and user", () => {
    expect(rateLimitKey("vote", "user-a")).toBe("vote:user-a");
    expect(rateLimitKey("vote", "user-a")).not.toBe(rateLimitKey("fix", "user-a"));
  });
});
