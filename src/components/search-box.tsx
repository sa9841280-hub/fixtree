"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function SearchBox({
  initialQuery = "",
  placeholder = "Search a problem, an error or a part number",
  autoFocus = false,
}: {
  initialQuery?: string;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  const router = useRouter();
  const [value, setValue] = useState(initialQuery);

  return (
    <form
      role="search"
      action="/problems"
      onSubmit={(event) => {
        event.preventDefault();
        const query = value.trim();
        router.push(query ? `/problems?q=${encodeURIComponent(query)}` : "/problems");
      }}
      className="flex w-full flex-col gap-2 sm:flex-row"
    >
      <label htmlFor="site-search" className="sr-only">
        Search problems
      </label>
      <input
        id="site-search"
        name="q"
        type="search"
        value={value}
        autoFocus={autoFocus}
        onChange={(event) => setValue(event.target.value)}
        placeholder={placeholder}
        className="input h-12 flex-1 text-base"
        enterKeyHint="search"
      />
      <button type="submit" className="btn btn-primary h-12 px-5">
        Search
      </button>
    </form>
  );
}
