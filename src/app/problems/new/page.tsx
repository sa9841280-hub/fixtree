import type { Metadata } from "next";
import Link from "next/link";
import { ProblemForm } from "@/components/problem-form";
import { getViewer } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Post a problem",
  description:
    "Describe a coding or electronics problem. FixTree shows similar problems first, so duplicate posts are rare.",
  alternates: { canonical: "/problems/new" },
};

export default async function NewProblemPage() {
  const viewer = await getViewer();
  const signedIn = Boolean(viewer.user);

  return (
    <div className="wrap max-w-3xl py-8 sm:py-12">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Post a problem</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
        Add the exact error and your setup. As you type, FixTree shows similar problems, so you can
        join an existing thread instead of posting a duplicate.
      </p>

      <div className="mt-6">
        {signedIn ? (
          <ProblemForm />
        ) : (
          <div className="card p-6 text-center">
            <h2 className="text-lg font-semibold">Sign in to post</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
              {viewer.demo
                ? "This site is in demo mode, so posting is off. Connect Supabase to turn on login and posting."
                : "Browsing is open to everyone. A login keeps spam out and puts your name on the fixes you share."}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link href="/login" className="btn btn-primary">
                Sign in
              </Link>
              <Link href="/problems" className="btn">
                Browse problems
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
