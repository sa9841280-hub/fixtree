"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getViewer } from "./auth";
import { isSupabaseConfigured } from "./env";
import { moderateContent } from "./moderation";
import { canEditContent, canModerate, canVote } from "./permissions";
import { LIMITS, rateLimitKey } from "./rate-limit";
import { createSupabaseServerClient } from "./supabase/server";
import {
  fixInputSchema,
  parseTags,
  problemInputSchema,
  reportInputSchema,
  voteInputSchema,
} from "./validation";

export interface FormState {
  ok: boolean;
  error?: string;
  notices?: string[];
  fieldErrors?: Record<string, string[]>;
}

function fail(error: string, extra: Partial<FormState> = {}): FormState {
  return { ok: false, error, ...extra };
}

function demoError(): FormState {
  return fail("Demo mode is read-only. Connect Supabase to post, vote and report.");
}

function authError(): FormState {
  return fail("Sign in first. Browsing is open, but posting and voting need an account.");
}

async function withinRateLimit(action: keyof typeof LIMITS, userId: string): Promise<boolean> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return false;
  const { limit, windowMs } = LIMITS[action];
  const { data, error } = await supabase.rpc("check_rate_limit", {
    p_key: rateLimitKey(action, userId),
    p_limit: limit,
    p_window_seconds: Math.round(windowMs / 1000),
  });
  if (error) {
    console.error("rate limit check failed:", error.message);
    // Fail closed on unexpected database errors for writes.
    return false;
  }
  return data === true;
}

/* -------------------------------- problems -------------------------------- */

export async function createProblem(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!isSupabaseConfigured()) return demoError();
  const viewer = await getViewer();
  if (!viewer.actor) return authError();

  const parsed = problemInputSchema.safeParse({
    title: formData.get("title") ?? "",
    details: formData.get("details") ?? "",
    topic: formData.get("topic") ?? "coding",
    setup: {
      os: formData.get("os") ?? "",
      board: formData.get("board") ?? "",
      version: formData.get("version") ?? "",
    },
    tags: parseTags(String(formData.get("tags") ?? "")),
  });

  if (!parsed.success) {
    return fail("Check the form and try again.", {
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    });
  }

  const moderation = moderateContent(`${parsed.data.title}\n${parsed.data.details}`);
  if (moderation.blocked) {
    return fail(`This problem was not posted. ${moderation.reasons.join(" ")}`);
  }

  if (!(await withinRateLimit("problem", viewer.actor.id))) {
    return fail("You posted several problems recently. Wait an hour and try again.");
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return fail("Could not reach the database. Try again.");

  const { data, error } = await supabase
    .from("problems")
    .insert({
      author_id: viewer.actor.id,
      title: parsed.data.title,
      details: parsed.data.details,
      topic: parsed.data.topic,
      os: parsed.data.setup.os,
      board: parsed.data.setup.board,
      version: parsed.data.setup.version,
      tags: parsed.data.tags,
      status: "open",
    })
    .select("id")
    .single();

  if (error || !data) {
    console.error("createProblem failed:", error?.message);
    return fail("The problem was not saved. Try again.");
  }

  revalidatePath("/");
  revalidatePath("/problems");
  redirect(`/problems/${data.id}`);
}

export async function createFix(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!isSupabaseConfigured()) return demoError();
  const viewer = await getViewer();
  if (!viewer.actor) return authError();

  const problemId = String(formData.get("problemId") ?? "");
  const stepsRaw = String(formData.get("steps") ?? "");
  const steps = stepsRaw
    .split("\n")
    .map((line) => line.replace(/^\s*(?:\d+[.)]|[-*])\s*/, "").trim())
    .filter(Boolean);

  const parentFixIdRaw = String(formData.get("parentFixId") ?? "");
  const parsed = fixInputSchema.safeParse({
    title: formData.get("title") ?? "",
    steps,
    parentFixId: parentFixIdRaw.length > 0 ? parentFixIdRaw : null,
  });

  if (!parsed.success) {
    return fail("Check the fix and try again.", {
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    });
  }
  if (!/^[0-9a-f-]{36}$/i.test(problemId)) return fail("This problem link is not valid.");

  const moderation = moderateContent(`${parsed.data.title}\n${steps.join("\n")}`);
  if (moderation.blocked) {
    return fail(`This fix was not posted. ${moderation.reasons.join(" ")}`);
  }

  if (!(await withinRateLimit("fix", viewer.actor.id))) {
    return fail("You added several fixes recently. Wait an hour and try again.");
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return fail("Could not reach the database. Try again.");

  if (parsed.data.parentFixId) {
    const { data: parent } = await supabase
      .from("fixes")
      .select("id, problem_id")
      .eq("id", parsed.data.parentFixId)
      .maybeSingle();
    if (!parent || parent.problem_id !== problemId) {
      return fail("The parent fix does not belong to this problem.");
    }
  }

  const { error } = await supabase.from("fixes").insert({
    problem_id: problemId,
    author_id: viewer.actor.id,
    parent_fix_id: parsed.data.parentFixId,
    title: parsed.data.title,
    steps: parsed.data.steps,
  });

  if (error) {
    console.error("createFix failed:", error.message);
    return fail("The fix was not saved. Try again.");
  }

  revalidatePath(`/problems/${problemId}`);
  return { ok: true, notices: moderation.notices };
}

/* ---------------------------------- votes --------------------------------- */

export async function castVote(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!isSupabaseConfigured()) return demoError();
  const viewer = await getViewer();
  if (!viewer.actor) return authError();

  const parsed = voteInputSchema.safeParse({
    fixId: formData.get("fixId") ?? "",
    worked: String(formData.get("worked")) === "true",
    setup: {
      os: formData.get("os") ?? "",
      board: formData.get("board") ?? "",
      version: formData.get("version") ?? "",
    },
    note: formData.get("note") ?? "",
  });

  if (!parsed.success) {
    return fail("Check the vote and try again.", {
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    });
  }

  const moderation = moderateContent(parsed.data.note ?? "");
  if (moderation.blocked) {
    return fail(`This vote was not saved. ${moderation.reasons.join(" ")}`);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return fail("Could not reach the database. Try again.");

  const { data: fix } = await supabase
    .from("fixes")
    .select("id, author_id, problem_id")
    .eq("id", parsed.data.fixId)
    .maybeSingle();

  if (!fix) return fail("This fix no longer exists.");
  if (!canVote(viewer.actor, { authorId: fix.author_id })) {
    return fail("You cannot vote on your own fix.");
  }

  if (!(await withinRateLimit("vote", viewer.actor.id))) {
    return fail("Too many votes in a short time. Try again later.");
  }

  const { error } = await supabase.from("fix_votes").upsert(
    {
      fix_id: parsed.data.fixId,
      user_id: viewer.actor.id,
      worked: parsed.data.worked,
      setup_os: parsed.data.setup.os,
      setup_board: parsed.data.setup.board,
      setup_version: parsed.data.setup.version,
      note: parsed.data.note,
      created_at: new Date().toISOString(),
    },
    { onConflict: "fix_id,user_id" },
  );

  if (error) {
    console.error("castVote failed:", error.message);
    return fail("The vote was not saved. Try again.");
  }

  revalidatePath(`/problems/${fix.problem_id}`);
  return { ok: true, notices: moderation.notices };
}

/* --------------------------------- reports -------------------------------- */

export async function createReport(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!isSupabaseConfigured()) return demoError();
  const viewer = await getViewer();
  if (!viewer.actor) return authError();

  const parsed = reportInputSchema.safeParse({
    problemId: formData.get("problemId") || null,
    fixId: formData.get("fixId") || null,
    reason: formData.get("reason") ?? "other",
    details: formData.get("details") ?? "",
  });
  if (!parsed.success) return fail("Choose a reason and try again.");
  if (!parsed.data.problemId && !parsed.data.fixId) return fail("Nothing to report.");

  const moderation = moderateContent(parsed.data.details ?? "");
  if (moderation.blocked) return fail("Keep the report factual and short.");

  if (!(await withinRateLimit("report", viewer.actor.id))) {
    return fail("You sent several reports today. Wait a day and try again.");
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return fail("Could not reach the database. Try again.");

  const { error } = await supabase.from("reports").insert({
    reporter_id: viewer.actor.id,
    problem_id: parsed.data.problemId,
    fix_id: parsed.data.fixId,
    reason: parsed.data.reason,
    details: parsed.data.details,
  });

  if (error) {
    console.error("createReport failed:", error.message);
    return fail("The report was not saved. Try again.");
  }

  return { ok: true, notices: ["Thank you. A moderator will look at this."] };
}

/* ------------------------------ moderation -------------------------------- */

export async function resolveReport(formData: FormData): Promise<void> {
  const viewer = await getViewer();
  if (!canModerate(viewer.actor)) return;

  const reportId = String(formData.get("reportId") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(reportId)) return;
  if (status !== "resolved" && status !== "dismissed") return;

  const supabase = await createSupabaseServerClient();
  if (!supabase) return;
  await supabase.from("reports").update({ status }).eq("id", reportId);
  revalidatePath("/admin");
}

export async function setProblemStatus(formData: FormData): Promise<void> {
  const viewer = await getViewer();
  if (!canModerate(viewer.actor)) return;

  const problemId = String(formData.get("problemId") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(problemId)) return;
  if (!["open", "solved", "hidden"].includes(status)) return;

  const supabase = await createSupabaseServerClient();
  if (!supabase) return;
  await supabase.from("problems").update({ status }).eq("id", problemId);
  revalidatePath("/admin");
  revalidatePath(`/problems/${problemId}`);
}

export async function deleteFix(formData: FormData): Promise<void> {
  const viewer = await getViewer();
  const fixId = String(formData.get("fixId") ?? "");
  const problemId = String(formData.get("problemId") ?? "");
  if (!viewer.actor || !/^[0-9a-f-]{36}$/i.test(fixId)) return;

  const supabase = await createSupabaseServerClient();
  if (!supabase) return;
  const { data: fix } = await supabase.from("fixes").select("author_id").eq("id", fixId).maybeSingle();
  if (!fix || !canEditContent(viewer.actor, fix.author_id)) return;

  await supabase.from("fixes").delete().eq("id", fixId);
  if (/^[0-9a-f-]{36}$/i.test(problemId)) revalidatePath(`/problems/${problemId}`);
}
