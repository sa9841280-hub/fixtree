"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useActionState } from "react";
import { createProblem, type FormState } from "@/lib/actions";
import { moderateContent } from "@/lib/moderation";

const initial: FormState = { ok: false };

interface Similar {
  id: string;
  title: string;
  topic: string;
  voteCount: number;
  successRate: number;
  isDemo: boolean;
}

export function ProblemForm() {
  const [state, formAction, pending] = useActionState(createProblem, initial);
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [similar, setSimilar] = useState<Similar[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (title.trim().length < 6) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(
          `/api/similar?title=${encodeURIComponent(title)}&details=${encodeURIComponent(details.slice(0, 300))}`,
          { signal: controller.signal },
        );
        if (!response.ok) return;
        const data = (await response.json()) as { problems?: Similar[] };
        setSimilar(data.problems ?? []);
      } catch {
        // Offline or aborted: the form still works.
      } finally {
        setLoading(false);
      }
    }, 450);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [title, details]);

  const moderation = moderateContent(`${title}\n${details}`);
  const visibleSimilar = title.trim().length >= 6 ? similar : [];

  return (
    <div className="space-y-4">
      {visibleSimilar.length > 0 ? (
        <section
          className="rounded-xl border border-warn/40 bg-warn-soft p-4"
          aria-live="polite"
          aria-label="Similar problems"
        >
          <h2 className="text-sm font-semibold text-warn">
            Similar problems already on FixTree
          </h2>
          <ul className="mt-2 space-y-1.5">
            {visibleSimilar.map((item) => (
              <li key={item.id} className="text-sm">
                <Link href={`/problems/${item.id}`} className="link">
                  {item.title}
                </Link>{" "}
                <span className="text-xs text-muted">
                  · {item.voteCount} votes · {item.successRate}% success
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-warn">
            Read these first. If one is the same problem, add your setup there instead.
          </p>
        </section>
      ) : title.trim().length >= 6 ? (
        <p className="text-xs text-muted" aria-live="polite">
          {loading ? "Checking for similar problems…" : "No close match found."}
        </p>
      ) : null}

      <form action={formAction} className="card p-4 sm:p-6">
        <fieldset className="space-y-4" disabled={pending}>
          <legend className="sr-only">Post a problem</legend>

          <div>
            <label className="label" htmlFor="title">
              Title
            </label>
            <input
              id="title"
              name="title"
              className="input"
              required
              minLength={8}
              maxLength={140}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Next.js build fails: Module not found '@/components/Button'"
            />
            {state.fieldErrors?.title ? (
              <p className="mt-1 text-xs text-danger">{state.fieldErrors.title[0]}</p>
            ) : (
              <p className="hint">State the exact error or symptom.</p>
            )}
          </div>

          <div>
            <span className="label">Topic</span>
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: "coding", label: "Coding" },
                { value: "electronics", label: "Electronics" },
              ].map((option, index) => (
                <label
                  key={option.value}
                  className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-line-strong bg-surface text-sm font-medium has-checked:border-brand has-checked:bg-brand-soft has-checked:text-brand"
                >
                  <input
                    type="radio"
                    name="topic"
                    value={option.value}
                    defaultChecked={index === 0}
                    className="accent-[var(--brand)]"
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="label" htmlFor="details">
              Details
            </label>
            <textarea
              id="details"
              name="details"
              rows={8}
              required
              minLength={30}
              maxLength={8000}
              value={details}
              onChange={(event) => setDetails(event.target.value)}
              className="input"
              placeholder="What happens? What did you expect? What did you already try? Include the full error text."
            />
            {state.fieldErrors?.details ? (
              <p className="mt-1 text-xs text-danger">{state.fieldErrors.details[0]}</p>
            ) : (
              <p className="hint">At least 30 characters. Plain text, no personal data.</p>
            )}
          </div>

          <fieldset>
            <legend className="label">Setup tags</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="text-xs text-muted" htmlFor="os">
                  OS
                </label>
                <input id="os" name="os" className="input mt-1" placeholder="Windows 11" maxLength={60} />
              </div>
              <div>
                <label className="text-xs text-muted" htmlFor="board">
                  Board
                </label>
                <input id="board" name="board" className="input mt-1" placeholder="Arduino Uno R3" maxLength={60} />
              </div>
              <div>
                <label className="text-xs text-muted" htmlFor="version">
                  Version
                </label>
                <input id="version" name="version" className="input mt-1" placeholder="Node 22" maxLength={60} />
              </div>
            </div>
            <p className="hint">Optional, but ranking works better with them.</p>
          </fieldset>

          <div>
            <label className="label" htmlFor="tags">
              Tags
            </label>
            <input
              id="tags"
              name="tags"
              className="input"
              placeholder="nextjs, typescript, build"
              maxLength={120}
            />
            <p className="hint">Comma separated, up to 6.</p>
          </div>
        </fieldset>

        {moderation.blocked ? (
          <div role="alert" className="mt-4 rounded-lg border border-danger/40 bg-danger-soft px-3 py-2 text-sm text-danger">
            <p className="font-semibold">This content is not allowed.</p>
            <ul className="mt-1 list-disc pl-5">
              {moderation.reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {moderation.level === "warn" ? (
          <div role="status" className="mt-4 rounded-lg border border-warn/40 bg-warn-soft px-3 py-2 text-sm text-warn">
            {moderation.notices.map((notice) => (
              <p key={notice}>{notice}</p>
            ))}
          </div>
        ) : null}

        {state.error ? (
          <p role="alert" className="mt-4 rounded-lg border border-danger/40 bg-danger-soft px-3 py-2 text-sm text-danger">
            {state.error}
          </p>
        ) : null}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={pending || moderation.blocked}
          >
            {pending ? "Posting…" : "Post problem"}
          </button>
          <Link href="/problems" className="text-sm text-muted underline underline-offset-2">
            Cancel
          </Link>
        </div>
        <p className="hint">
          Dangerous or illegal content is blocked. Medical, legal and emergency questions get a
          warning. This site is not a substitute for professional help.
        </p>
      </form>
    </div>
  );
}
