import type { Problem } from "./types";

const STOP_WORDS = new Set([
  "a", "an", "the", "and", "or", "but", "is", "are", "was", "were", "be", "been",
  "to", "of", "in", "on", "at", "for", "with", "from", "by", "as", "it", "this",
  "that", "my", "me", "i", "we", "you", "your", "not", "no", "do", "does", "did",
  "when", "after", "before", "why", "how", "what", "error", "fails", "failed",
  "problem", "issue", "help", "please", "does", "doesn", "can", "cannot", "will",
  "won", "t", "but", "so", "then", "than", "there", "here", "have", "has", "had",
]);

export function tokenize(text: string): string[] {
  return (text ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9+#.]+/g, " ")
    .split(" ")
    .map((token) => token.trim())
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

/**
 * Scores how close a candidate problem is to a new title and details.
 * 0 means unrelated. 1 means an almost exact title match.
 */
export function similarityScore(source: { title: string; details?: string }, candidate: Problem): number {
  const sourceTitle = new Set(tokenize(source.title));
  const sourceBody = new Set(tokenize(source.details ?? ""));
  const candidateTitle = new Set(tokenize(candidate.title));
  const candidateBody = new Set(tokenize(`${candidate.title} ${candidate.details}`));

  if (sourceTitle.size === 0) return 0;

  let titleHits = 0;
  for (const token of sourceTitle) if (candidateTitle.has(token)) titleHits += 1;

  let bodyHits = 0;
  for (const token of sourceBody) if (candidateBody.has(token)) bodyHits += 1;

  const titleScore = titleHits / sourceTitle.size;
  const bodyScore = sourceBody.size === 0 ? 0 : bodyHits / sourceBody.size;

  let score = titleScore * 0.75 + bodyScore * 0.25;
  if (candidate.setup.os && source.title.includes(candidate.setup.os)) score += 0.05;
  return Math.min(1, Number(score.toFixed(3)));
}

/** Top matches above the threshold. */
export function findSimilarIn(
  problems: Problem[],
  source: { title: string; details?: string },
  options: { limit?: number; threshold?: number; excludeId?: string } = {},
): Problem[] {
  const { limit = 5, threshold = 0.34, excludeId } = options;
  return problems
    .filter((problem) => problem.id !== excludeId && problem.status !== "hidden")
    .map((problem) => ({ problem, score: similarityScore(source, problem) }))
    .filter((entry) => entry.score >= threshold)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.problem);
}

/** Small set of keywords used to suggest tags. */
export function suggestTags(title: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const token of tokenize(title)) {
    if (token.length < 3 || seen.has(token) || result.length >= 4) continue;
    seen.add(token);
    result.push(token);
  }
  return result;
}
