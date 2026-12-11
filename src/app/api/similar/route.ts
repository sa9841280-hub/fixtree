import { NextResponse, type NextRequest } from "next/server";
import { getSimilarProblems } from "@/lib/data";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const title = (url.searchParams.get("title") ?? "").slice(0, 140);
  const details = (url.searchParams.get("details") ?? "").slice(0, 500);
  const excludeId = url.searchParams.get("exclude") ?? undefined;

  if (title.trim().length < 4) return NextResponse.json({ problems: [] });

  const problems = await getSimilarProblems({ title, details }, { limit: 4, excludeId });

  return NextResponse.json({
    problems: problems.map((summary) => ({
      id: summary.problem.id,
      title: summary.problem.title,
      topic: summary.problem.topic,
      voteCount: summary.voteCount,
      successRate: Math.round(summary.successRate * 100),
      isDemo: summary.problem.isDemo,
    })),
  });
}
