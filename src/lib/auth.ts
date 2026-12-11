import "server-only";
import { isSupabaseConfigured } from "./env";
import { createSupabaseServerClient } from "./supabase/server";
import type { Actor } from "./permissions";
import type { Profile, Role } from "./types";

export interface Viewer {
  user: { id: string; email: string | null } | null;
  profile: Profile | null;
  actor: Actor | null;
  demo: boolean;
}

const guest: Viewer = { user: null, profile: null, actor: null, demo: false };

export async function getViewer(): Promise<Viewer> {
  if (!isSupabaseConfigured()) return { ...guest, demo: true };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ...guest, demo: true };

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return guest;

  const user = data.user;
  const { data: profileRow } = await supabase
    .from("profiles")
    .select("id,handle,display_name,avatar_url,role")
    .eq("id", user.id)
    .maybeSingle();

  const fallbackHandle =
    (user.user_metadata?.user_name as string | undefined) ??
    (user.email ? user.email.split("@")[0] : `user-${user.id.slice(0, 6)}`);

  const profile: Profile = profileRow
    ? {
        id: profileRow.id,
        handle: profileRow.handle,
        displayName: profileRow.display_name,
        avatarUrl: profileRow.avatar_url,
        role: (profileRow.role === "admin" ? "admin" : "user") as Role,
      }
    : {
        id: user.id,
        handle: fallbackHandle,
        displayName: fallbackHandle,
        avatarUrl: (user.user_metadata?.avatar_url as string | undefined) ?? null,
        role: "user",
      };

  return {
    user: { id: user.id, email: user.email ?? null },
    profile,
    actor: { id: user.id, role: profile.role },
    demo: false,
  };
}
