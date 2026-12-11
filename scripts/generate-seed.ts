/**
 * Writes supabase/seed.sql from src/lib/demo-data.ts, so the 15 demo problems
 * are identical in demo mode and in the database.
 *
 * Run: node scripts/generate-seed.ts
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { demoFixes, demoProblems, demoProfiles, demoVotes } from "../src/lib/demo-data.ts";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

const uuid = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

const profileId = new Map<string, string>();
demoProfiles.forEach((profile, index) => profileId.set(profile.id, uuid(1000 + index)));

const voterCount = 40;
const voterId = (index: number): string => uuid(2000 + (index % voterCount));

const problemId = new Map<string, string>();
demoProblems.forEach((problem, index) => problemId.set(problem.id, uuid(100 + index)));

const fixId = new Map<string, string>();
demoFixes.forEach((fix, index) => fixId.set(fix.id, uuid(500 + index)));

const sql = (value: string | null | undefined): string =>
  value === null || value === undefined ? "null" : `'${value.replace(/'/g, "''")}'`;

const textArray = (values: string[]): string => {
  if (values.length === 0) return "array[]::text[]";
  return `array[${values.map((value) => sql(value)).join(", ")}]::text[]`;
};

const lines: string[] = [];
lines.push("-- GENERATED FILE. Do not edit by hand: run `node scripts/generate-seed.ts`.");
lines.push("-- 15 demo problems, clearly labelled with is_demo = true.");
lines.push("-- Remove with: delete from public.problems where is_demo = true;");

lines.push("\nbegin;");
lines.push("\n-- demo content from a previous run");
lines.push("delete from public.problems where is_demo = true;");
lines.push(
  `delete from public.profiles where id in (${demoProfiles
    .map((profile) => sql(profileId.get(profile.id)!))
    .join(", ")});`,
);
lines.push(
  `delete from public.profiles where id in (${Array.from({ length: voterCount }, (_, i) =>
    sql(voterId(i)),
  ).join(", ")});`,
);

lines.push("\n-- demo authors");
for (const profile of demoProfiles) {
  lines.push(
    `insert into public.profiles (id, handle, display_name, avatar_url, role) values (${[
      sql(profileId.get(profile.id)!),
      sql(profile.handle),
      sql(profile.displayName),
      sql(profile.avatarUrl),
      sql(profile.role),
    ].join(", ")}) on conflict (id) do nothing;`,
  );
}

lines.push("\n-- demo voters (fixed ids so votes stay one per user per fix)");
for (let index = 0; index < voterCount; index += 1) {
  lines.push(
    `insert into public.profiles (id, handle, display_name, role) values (${[
      sql(voterId(index)),
      sql(`demo-voter-${index + 1}`),
      sql(`Demo voter ${index + 1}`),
      sql("user"),
    ].join(", ")}) on conflict (id) do nothing;`,
  );
}

lines.push("\n-- demo problems");
for (const problem of demoProblems) {
  lines.push(
    `insert into public.problems (id, author_id, title, details, topic, os, board, version, tags, status, is_demo, created_at, updated_at) values (${[
      sql(problemId.get(problem.id)!),
      sql(profileId.get(problem.authorId)!),
      sql(problem.title),
      sql(problem.details),
      sql(problem.topic),
      sql(problem.setup.os),
      sql(problem.setup.board),
      sql(problem.setup.version),
      textArray(problem.tags),
      sql(problem.status),
      "true",
      sql(problem.createdAt),
      sql(problem.updatedAt),
    ].join(", ")}) on conflict (id) do nothing;`,
  );
}

lines.push("\n-- demo fixes (parent_fix_id creates the follow-up branches)");
for (const fix of demoFixes) {
  lines.push(
    `insert into public.fixes (id, problem_id, author_id, parent_fix_id, title, steps, is_demo, created_at) values (${[
      sql(fixId.get(fix.id)!),
      sql(problemId.get(fix.problemId)!),
      sql(profileId.get(fix.authorId)!),
      sql(fix.parentFixId ? fixId.get(fix.parentFixId)! : null),
      sql(fix.title),
      textArray(fix.steps),
      "true",
      sql(fix.createdAt),
    ].join(", ")}) on conflict (id) do nothing;`,
  );
}

lines.push("\n-- demo votes");
let voteNumber = 0;
for (const vote of demoVotes) {
  const userId = voterId(voteNumber);
  voteNumber += 1;
  lines.push(
    `insert into public.fix_votes (fix_id, user_id, worked, setup_os, setup_board, setup_version, note, created_at) values (${[
      sql(fixId.get(vote.fixId)!),
      sql(userId),
      String(vote.worked),
      sql(vote.setup.os),
      sql(vote.setup.board),
      sql(vote.setup.version),
      sql(vote.note),
      sql(vote.createdAt),
    ].join(", ")}) on conflict (fix_id, user_id) do nothing;`,
  );
}

lines.push("\ncommit;");
lines.push("");

mkdirSync(join(root, "supabase"), { recursive: true });
writeFileSync(join(root, "supabase", "seed.sql"), lines.join("\n"), "utf8");

console.log(
  `seed.sql: ${demoProblems.length} problems, ${demoFixes.length} fixes, ${demoVotes.length} votes.`,
);
