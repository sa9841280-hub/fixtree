import type { Profile, Role } from "./types";

export interface Actor {
  id: string;
  role: Role;
}

export function isSignedIn(actor: Actor | null | undefined): actor is Actor {
  return Boolean(actor?.id);
}

export function isAdmin(actor: Actor | null | undefined): boolean {
  return actor?.role === "admin";
}

export function canModerate(actor: Actor | null | undefined): boolean {
  return isAdmin(actor);
}

/** Anyone signed in can post. Guests can read only. */
export function canPost(actor: Actor | null | undefined): boolean {
  return isSignedIn(actor);
}

/** Owners edit their own content. Admins can edit any content. */
export function canEditContent(
  actor: Actor | null | undefined,
  authorId: string,
): boolean {
  if (!isSignedIn(actor)) return false;
  return actor.id === authorId || isAdmin(actor);
}

export function canEditProblem(
  actor: Actor | null | undefined,
  problem: { authorId: string },
): boolean {
  return canEditContent(actor, problem.authorId);
}

export function canDeleteFix(
  actor: Actor | null | undefined,
  fix: { authorId: string },
): boolean {
  return canEditContent(actor, fix.authorId);
}

/**
 * Voting needs a login, and you cannot vote on your own fix.
 * The database also enforces one vote per user per fix with a primary key.
 */
export function canVote(
  actor: Actor | null | undefined,
  fix: { authorId: string },
): boolean {
  if (!isSignedIn(actor)) return false;
  if (fix.authorId === actor.id) return false;
  return true;
}

export function canReport(actor: Actor | null | undefined): boolean {
  return isSignedIn(actor);
}

export function canViewProblem(
  actor: Actor | null | undefined,
  problem: { status: string },
): boolean {
  return problem.status !== "hidden" || isAdmin(actor);
}

/** Everyone can read a public profile. Only the owner can change it. */
export function canEditProfile(
  actor: Actor | null | undefined,
  profile: Pick<Profile, "id" | "role">,
): boolean {
  return isSignedIn(actor) && actor.id === profile.id;
}

/** Role changes are admin-only and never self-service. */
export function canChangeRole(
  actor: Actor | null | undefined,
  targetId: string,
  nextRole: Role,
): boolean {
  if (!isSignedIn(actor) || actor.role !== "admin") return false;
  if (actor.id === targetId) return false;
  return nextRole === "user" || nextRole === "admin";
}
