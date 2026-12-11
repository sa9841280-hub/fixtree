import { DISCLAIMER } from "@/lib/moderation";

export function Disclaimer({ compact = false }: { compact?: boolean }) {
  return (
    <aside
      className="rounded-xl border border-line bg-raised px-4 py-3 text-sm text-muted"
      aria-label="Safety notice"
    >
      <p>
        <span className="font-semibold text-ink">Not medical, legal or emergency help.</span>{" "}
        {compact
          ? "For danger or injury, call your local emergency number."
          : DISCLAIMER.replace("FixTree is not medical, legal or emergency help. ", "")}
      </p>
    </aside>
  );
}
