import { z } from "zod";

const setupField = z
  .string()
  .trim()
  .max(60, "Keep this under 60 characters.")
  .optional()
  .transform((value) => (value && value.length > 0 ? value : null));

export const setupSchema = z.object({
  os: setupField,
  board: setupField,
  version: setupField,
});

export const topicSchema = z.enum(["coding", "electronics"]);

export const problemInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(8, "Give the problem a clear title (at least 8 characters).")
    .max(140, "Keep the title under 140 characters."),
  details: z
    .string()
    .trim()
    .min(30, "Describe what happens and what you tried (at least 30 characters).")
    .max(8000, "Keep the details under 8000 characters."),
  topic: topicSchema,
  setup: setupSchema,
  tags: z
    .array(z.string().trim().min(1).max(24))
    .max(6, "Use at most 6 tags.")
    .optional()
    .default([]),
});

export const fixInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, "Give the fix a short title (at least 5 characters).")
    .max(140, "Keep the title under 140 characters."),
  steps: z
    .array(z.string().trim().min(3, "Each step needs a few words.").max(1000))
    .min(1, "Add at least one step.")
    .max(20, "Use at most 20 steps."),
  parentFixId: z.string().uuid().nullable().optional().default(null),
});

export const voteInputSchema = z.object({
  fixId: z.string().uuid(),
  worked: z.boolean(),
  setup: setupSchema,
  note: z
    .string()
    .trim()
    .max(500, "Keep the note under 500 characters.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
});

export const reportInputSchema = z.object({
  problemId: z.string().uuid().nullable().optional(),
  fixId: z.string().uuid().nullable().optional(),
  reason: z.enum(["spam", "dangerous", "illegal", "abuse", "wrong", "other"]),
  details: z
    .string()
    .trim()
    .max(1000, "Keep the details under 1000 characters.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
});

export function splitSteps(raw: string): string[] {
  return raw
    .split("\n")
    .map((line) => line.replace(/^\s*(?:\d+[.)]|[-*])\s*/, "").trim())
    .filter((line) => line.length > 0);
}

export function parseTags(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(",")
        .map((tag) => tag.trim().toLowerCase())
        .filter((tag) => tag.length > 0),
    ),
  ).slice(0, 6);
}

export type ProblemInput = z.infer<typeof problemInputSchema>;
export type FixInput = z.infer<typeof fixInputSchema>;
export type VoteInput = z.infer<typeof voteInputSchema>;
export type ReportInput = z.infer<typeof reportInputSchema>;
