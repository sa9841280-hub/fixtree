"use server";

import { redirect } from "next/navigation";
import { SITE_URL, isSupabaseConfigured } from "./env";
import { createSupabaseServerClient } from "./supabase/server";

export async function signInWithProvider(formData: FormData): Promise<void> {
  const provider = String(formData.get("provider") ?? "");
  if (provider !== "github" && provider !== "google") return;
  if (!isSupabaseConfigured()) redirect("/login?error=demo");

  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/login?error=config");

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: `${SITE_URL}/auth/callback?next=/problems`,
    },
  });

  if (error || !data.url) redirect("/login?error=oauth");
  redirect(data.url);
}

export async function signOutAction(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  if (supabase) await supabase.auth.signOut();
  redirect("/");
}
