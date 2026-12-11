"use client";

import { useActionState } from "react";
import { castVote, type FormState } from "@/lib/actions";
import type { Setup, Vote } from "@/lib/types";

const initial: FormState = { ok: false };

export function VoteForm({
  fixId,
  defaultSetup,
  myVote,
}: {
  fixId: string;
  defaultSetup: Setup;
  myVote: Vote | null;
}) {
  const [state, formAction, pending] = useActionState(castVote, initial);
  const setup = myVote?.setup ?? defaultSetup;

  return (
    <form action={formAction} className="mt-4 rounded-xl border border-line bg-raised p-3 sm:p-4">
      <input type="hidden" name="fixId" value={fixId} />
      <fieldset>
        <legend className="text-sm font-semibold">
          {myVote ? "Change your result" : "Did this fix work for you?"}
        </legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <label className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-line-strong bg-surface px-3 text-sm font-medium has-checked:border-brand has-checked:bg-brand-soft has-checked:text-brand">
            <input
              type="radio"
              name="worked"
              value="true"
              defaultChecked={myVote ? myVote.worked : true}
              className="accent-[var(--brand)]"
            />
            Worked
          </label>
          <label className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-line-strong bg-surface px-3 text-sm font-medium has-checked:border-danger has-checked:bg-danger-soft has-checked:text-danger">
            <input
              type="radio"
              name="worked"
              value="false"
              defaultChecked={myVote ? !myVote.worked : false}
              className="accent-[var(--danger)]"
            />
            Failed
          </label>
        </div>
      </fieldset>

      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor={`os-${fixId}`}>
            OS
          </label>
          <input
            id={`os-${fixId}`}
            name="os"
            className="input"
            defaultValue={setup.os ?? ""}
            placeholder="Windows 11"
            autoComplete="off"
          />
        </div>
        <div>
          <label className="label" htmlFor={`board-${fixId}`}>
            Board
          </label>
          <input
            id={`board-${fixId}`}
            name="board"
            className="input"
            defaultValue={setup.board ?? ""}
            placeholder="Arduino Uno"
            autoComplete="off"
          />
        </div>
        <div>
          <label className="label" htmlFor={`version-${fixId}`}>
            Version
          </label>
          <input
            id={`version-${fixId}`}
            name="version"
            className="input"
            defaultValue={setup.version ?? ""}
            placeholder="Node 22"
            autoComplete="off"
          />
        </div>
      </div>

      <div className="mt-3">
        <label className="label" htmlFor={`note-${fixId}`}>
          Short note (optional)
        </label>
        <textarea
          id={`note-${fixId}`}
          name="note"
          rows={2}
          maxLength={500}
          defaultValue={myVote?.note ?? ""}
          className="input"
          placeholder="What changed the result? Any step that differed?"
        />
      </div>

      {state.error ? (
        <p role="alert" className="mt-3 rounded-lg border border-danger/40 bg-danger-soft px-3 py-2 text-sm text-danger">
          {state.error}
        </p>
      ) : null}
      {state.ok ? (
        <p role="status" className="mt-3 rounded-lg border border-brand/40 bg-brand-soft px-3 py-2 text-sm text-brand">
          Vote saved. The ranking is updated.
        </p>
      ) : null}

      <button type="submit" className="btn btn-primary mt-3 w-full sm:w-auto" disabled={pending}>
        {pending ? "Saving…" : myVote ? "Update vote" : "Save vote"}
      </button>
      <p className="hint">
        One vote per user per fix. You cannot vote on your own fix.
      </p>
    </form>
  );
}
