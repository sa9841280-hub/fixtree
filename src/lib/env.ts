export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
).replace(/\/$/, "");

export const SITE_NAME = "FixTree";
export const SITE_DESCRIPTION =
  "FixTree is a place to solve problems with fixes proven by real results. Ranked by success rate, not by loud opinions.";

/**
 * Without these values the site runs in demo mode: 15 labelled demo problems,
 * read-only, no login. Set them to use Supabase.
 */
export function isSupabaseConfigured(): boolean {
  return (
    SUPABASE_URL.startsWith("https://") &&
    SUPABASE_ANON_KEY.length > 20 &&
    !SUPABASE_URL.includes("your-project-ref")
  );
}
