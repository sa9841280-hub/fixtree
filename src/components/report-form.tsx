"use client";

import { useActionState } from "react";
import { createReport, type FormState } from "@/lib/actions";

const initial: FormState = { ok: false };

export function ReportForm({
  problemId = null,
  fixId = null,
  compact = false,
}: {
  problemId?: string | null;
  fixId?: string | null;
  compact?: boolean;
}) {
  const [state, formAction, pending] = useActionState(createReport, initial);

  return (
    <details className={compact ? "text-xs" : "text-sm"}>
      <summary className="cursor-pointer text-muted underline underline-offset-2 hover:text-ink">
        Report
      </summary>
      <form action={formAction} className="mt-2 max-w-sm rounded-lg border border-line bg-raised p-3">
        <input type="hidden" name="problemId" value={problemId ?? ""} />
        <input type="hidden" name="fixId" value={fixId ?? ""} />

        <label className="label" htmlFor={`reason-${fixId ?? problemId}`}>
          Reason
        </label>
        <select
          id={`reason-${fixId ?? problemId}`}
          name="reason"
          className="input"
          defaultValue="spam"
          required
        >
          <option value="spam">Spam or advertising</option>
          <option value="dangerous">Dangerous instructions</option>
          <option value="illegal">Illegal content</option>
          <option value="abuse">Abuse or harassment</option>
          <option value="wrong">Wrong or misleading</option>
          <option value="other">Other</option>
        </select>

        <label className="label mt-2" htmlFor={`details-${fixId ?? problemId}`}>
          Details (optional)
        </label>
        <textarea
          id={`details-${fixId ?? problemId}`}
          name="details"
          rows={2}
          maxLength={1000}
          className="input"
          placeholder="What is wrong?"
        />

        {state.error ? (
          <p role="alert" className="mt-2 rounded-md border border-danger/40 bg-danger-soft px-2 py-1 text-danger">
            {state.error}
          </p>
        ) : null}
        {state.ok ? (
          <p role="status" className="mt-2 rounded-md border border-brand/40 bg-brand-soft px-2 py-1 text-brand">
            Report sent to the moderators.
          </p>
        ) : null}

        <button type="submit" className="btn btn-sm mt-2" disabled={pending}>
          {pending ? "Sending…" : "Send report"}
        </button>
      </form>
    </details>
  );
}
