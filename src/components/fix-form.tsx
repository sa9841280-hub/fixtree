"use client";

import { useActionState } from "react";
import { createFix, type FormState } from "@/lib/actions";

const initial: FormState = { ok: false };

export function FixForm({
  problemId,
  parentFixId = null,
  parentTitle = null,
  defaultOpen = false,
}: {
  problemId: string;
  parentFixId?: string | null;
  parentTitle?: string | null;
  defaultOpen?: boolean;
}) {
  const [state, formAction, pending] = useActionState(createFix, initial);

  return (
    <details
      className="card mt-4 overflow-hidden"
      open={defaultOpen || Boolean(parentFixId) || undefined}
    >
      <summary className="cursor-pointer list-none px-4 py-3 text-sm font-semibold hover:text-brand sm:px-5">
        {parentFixId ? "Add a follow-up branch" : "Add a fix"}
        <span className="ml-2 font-normal text-muted">
          {parentFixId && parentTitle
            ? `If “${parentTitle}” failed, what should people try next?`
            : "Steps that worked for you"}
        </span>
      </summary>

      <form action={formAction} className="border-t border-line p-4 sm:p-5">
        <input type="hidden" name="problemId" value={problemId} />
        <input type="hidden" name="parentFixId" value={parentFixId ?? ""} />

        <div>
          <label className="label" htmlFor={`fix-title-${parentFixId ?? "root"}`}>
            Fix title
          </label>
          <input
            id={`fix-title-${parentFixId ?? "root"}`}
            name="title"
            className="input"
            required
            minLength={5}
            maxLength={140}
            placeholder="Replace the CH340 driver and select the new COM port"
          />
        </div>

        <div className="mt-3">
          <label className="label" htmlFor={`fix-steps-${parentFixId ?? "root"}`}>
            Steps, one per line
          </label>
          <textarea
            id={`fix-steps-${parentFixId ?? "root"}`}
            name="steps"
            rows={5}
            className="input font-mono text-sm"
            required
            placeholder={"1. Open Device Manager.\n2. Install the driver.\n3. Replug the board."}
          />
          <p className="hint">Numbers at the start are removed. Maximum 20 steps.</p>
        </div>

        {state.error ? (
          <p role="alert" className="mt-3 rounded-lg border border-danger/40 bg-danger-soft px-3 py-2 text-sm text-danger">
            {state.error}
          </p>
        ) : null}
        {state.ok ? (
          <p role="status" className="mt-3 rounded-lg border border-brand/40 bg-brand-soft px-3 py-2 text-sm text-brand">
            Fix saved. Scroll up to see it in the tree.
          </p>
        ) : null}

        <button type="submit" className="btn btn-primary mt-3" disabled={pending}>
          {pending ? "Saving…" : "Post fix"}
        </button>
        <p className="hint">
          Dangerous or illegal instructions are blocked. Fixes are checked before they are saved.
        </p>
      </form>
    </details>
  );
}
