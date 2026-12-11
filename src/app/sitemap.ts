import type { MetadataRoute } from "next";
import { listProblems } from "@/lib/data";
import { SITE_URL } from "@/lib/env";

// Rebuild at most once an hour instead of on every request.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const problems = await listProblems({ limit: 200 });

  return [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/problems`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/problems/new`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/guidelines`, changeFrequency: "monthly", priority: 0.4 },
    ...problems.map((summary) => ({
      url: `${SITE_URL}/problems/${summary.problem.id}`,
      lastModified: new Date(summary.problem.updatedAt),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
