import Link from "next/link";
import { DISCLAIMER } from "@/lib/moderation";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line bg-surface">
      <div className="wrap py-10">
        <div className="grid gap-8 sm:grid-cols-3">
          <div>
            <p className="text-base font-bold">FixTree</p>
            <p className="mt-2 max-w-xs text-sm text-muted">
              Solve problems with fixes proven by real results. Ranked by success rate, not by
              loud opinions.
            </p>
          </div>
          <nav aria-label="Footer" className="text-sm">
            <p className="font-semibold">Explore</p>
            <ul className="mt-2 space-y-1 text-muted">
              <li>
                <Link href="/problems" className="hover:text-ink">
                  All problems
                </Link>
              </li>
              <li>
                <Link href="/problems?topic=coding" className="hover:text-ink">
                  Coding
                </Link>
              </li>
              <li>
                <Link href="/problems?topic=electronics" className="hover:text-ink">
                  Electronics
                </Link>
              </li>
              <li>
                <Link href="/problems/new" className="hover:text-ink">
                  Post a problem
                </Link>
              </li>
            </ul>
          </nav>
          <div className="text-sm">
            <p className="font-semibold">Project</p>
            <ul className="mt-2 space-y-1 text-muted">
              <li>
                <Link href="/guidelines" className="hover:text-ink">
                  Guidelines and safety
                </Link>
              </li>
              <li>
                <a
                  href="https://github.com/sa9841280-hub/fixtree"
                  className="hover:text-ink"
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  Source on GitHub
                </a>
              </li>
              <li>
                <a href="https://github.com/sa9841280-hub/fixtree/blob/main/LICENSE" className="hover:text-ink">
                  MIT license
                </a>
              </li>
            </ul>
          </div>
        </div>
        <p className="mt-8 border-t border-line pt-6 text-xs leading-relaxed text-muted">
          {DISCLAIMER}
        </p>
      </div>
    </footer>
  );
}
