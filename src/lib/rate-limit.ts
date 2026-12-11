/** Fixed-window rate limit math, shared by the app and the tests. */

export const LIMITS = {
  problem: { limit: 5, windowMs: 60 * 60 * 1000 },
  fix: { limit: 10, windowMs: 60 * 60 * 1000 },
  vote: { limit: 60, windowMs: 60 * 60 * 1000 },
  report: { limit: 10, windowMs: 24 * 60 * 60 * 1000 },
} as const;

export type RateLimitAction = keyof typeof LIMITS;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterMs: number;
}

/**
 * Sliding-window check over stored action timestamps (milliseconds).
 * Old timestamps are ignored, so a burst cannot hide behind a fixed bucket.
 */
export function checkWindow(
  timestamps: number[],
  nowMs: number,
  limit: number,
  windowMs: number,
): RateLimitResult {
  if (limit <= 0) return { allowed: false, remaining: 0, retryAfterMs: windowMs };
  const recent = timestamps
    .filter((time) => Number.isFinite(time) && time <= nowMs && nowMs - time < windowMs)
    .sort((a, b) => a - b);

  if (recent.length < limit) {
    return { allowed: true, remaining: limit - recent.length, retryAfterMs: 0 };
  }

  const oldest = recent[recent.length - limit];
  const retryAfterMs = Math.max(0, windowMs - (nowMs - oldest));
  return { allowed: false, remaining: 0, retryAfterMs };
}

export function rateLimitFor(action: RateLimitAction): { limit: number; windowMs: number } {
  return LIMITS[action];
}

/** One key per user per action, so limits do not leak between actions. */
export function rateLimitKey(action: RateLimitAction, userId: string): string {
  return `${action}:${userId}`;
}
