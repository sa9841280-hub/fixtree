import type { Metadata } from "next";
import Link from "next/link";
import { Disclaimer } from "@/components/disclaimer";
import { LIMITS } from "@/lib/rate-limit";

export const metadata: Metadata = {
  title: "Guidelines and safety",
  description:
    "What FixTree allows, what it blocks, how ranking works and why this is not medical, legal or emergency help.",
  alternates: { canonical: "/guidelines" },
};

export default function GuidelinesPage() {
  return (
    <div className="wrap max-w-3xl py-8 sm:py-12">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Guidelines and safety</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
        FixTree works when people post what really happened. These rules keep the site useful and
        safe.
      </p>

      <div className="mt-6">
        <Disclaimer />
      </div>

      <section className="mt-8 space-y-3">
        <h2 className="text-lg font-bold">What makes a good problem</h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted">
          <li>State the exact error or symptom, in your own words.</li>
          <li>Add your setup: OS, board, and version. Ranking uses these fields.</li>
          <li>Say what you already tried, so people do not repeat it.</li>
          <li>Search first. The form shows similar problems before you post.</li>
        </ul>
      </section>

      <section className="mt-8 space-y-3">
        <h2 className="text-lg font-bold">What makes a good fix</h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted">
          <li>Use short numbered steps that another person can follow.</li>
          <li>Say when the fix applies, for example a board revision or an OS version.</li>
          <li>
            If a fix failed, add it as a follow-up branch: &ldquo;this failed, try this
            next&rdquo;. Failed attempts stay visible on purpose.
          </li>
          <li>Vote with your own setup and a short note. One vote per user per fix.</li>
        </ul>
      </section>

      <section className="mt-8 space-y-3">
        <h2 className="text-lg font-bold">How ranking works</h2>
        <p className="text-sm leading-relaxed text-muted">
          Each fix gets a score from the Wilson lower bound of its votes. With few votes the score
          stays low, so one vote cannot beat fifty. When you give your setup, votes from the same
          OS, board and version are used once there are at least three of them. The page says which
          votes were used. Failed votes are always shown, never hidden.
        </p>
      </section>

      <section className="mt-8 space-y-3">
        <h2 className="text-lg font-bold">What we block</h2>
        <p className="text-sm leading-relaxed text-muted">
          The posting form and the server check text against a block list. Content is rejected when
          it covers:
        </p>
        <ul className="grid gap-2 text-sm text-muted sm:grid-cols-2">
          {[
            "Explosives, bombs or incendiary devices",
            "Weapons built to harm people",
            "Malware, ransomware or covert access",
            "Breaking into accounts or systems you do not own",
            "Making or selling illegal drugs",
            "Self-harm or suicide methods",
            "Sexual content that involves minors",
            "Fraud, scams or fake documents",
            "Hardware steps that can cause fire, shock or injury",
            "Spam and advertising",
          ].map((item) => (
            <li key={item} className="rounded-lg border border-line bg-surface px-3 py-2">
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8 space-y-3">
        <h2 className="text-lg font-bold">Rate limits</h2>
        <p className="text-sm leading-relaxed text-muted">
          Limits are per account. They slow down spam without getting in the way of real use.
        </p>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">
          <li>{LIMITS.problem.limit} new problems per hour</li>
          <li>{LIMITS.fix.limit} new fixes per hour</li>
          <li>{LIMITS.vote.limit} votes per hour</li>
          <li>{LIMITS.report.limit} reports per day</li>
        </ul>
      </section>

      <section className="mt-8 space-y-3">
        <h2 className="text-lg font-bold">Moderation and reports</h2>
        <p className="text-sm leading-relaxed text-muted">
          Use the Report button on a problem or a fix. A moderator sees the report in the admin
          queue and can hide content, mark it solved, or close the report. Authors can edit their
          own content. Admins can act on any content.
        </p>
      </section>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/problems/new" className="btn btn-primary">
          Post a problem
        </Link>
        <Link href="/problems" className="btn">
          Browse problems
        </Link>
      </div>
    </div>
  );
}
