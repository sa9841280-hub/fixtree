import { describe, expect, it } from "vitest";
import {
  canChangeRole,
  canDeleteFix,
  canEditProblem,
  canEditProfile,
  canModerate,
  canPost,
  canReport,
  canViewProblem,
  canVote,
} from "@/lib/permissions";
import { moderateContent } from "@/lib/moderation";

const guest = null;
const owner = { id: "user-a", role: "user" as const };
const other = { id: "user-b", role: "user" as const };
const admin = { id: "admin-a", role: "admin" as const };

describe("browsing", () => {
  it("lets guests read public problems", () => {
    expect(canViewProblem(guest, { status: "open" })).toBe(true);
    expect(canViewProblem(guest, { status: "solved" })).toBe(true);
  });

  it("hides hidden problems from guests and users, not admins", () => {
    expect(canViewProblem(guest, { status: "hidden" })).toBe(false);
    expect(canViewProblem(other, { status: "hidden" })).toBe(false);
    expect(canViewProblem(admin, { status: "hidden" })).toBe(true);
  });
});

describe("posting", () => {
  it("needs a login", () => {
    expect(canPost(guest)).toBe(false);
    expect(canPost(owner)).toBe(true);
  });
});

describe("editing", () => {
  const problem = { authorId: owner.id };

  it("lets the owner edit their own problem", () => {
    expect(canEditProblem(owner, problem)).toBe(true);
  });

  it("blocks other users", () => {
    expect(canEditProblem(other, problem)).toBe(false);
    expect(canEditProblem(guest, problem)).toBe(false);
  });

  it("lets admins edit and delete any content", () => {
    expect(canEditProblem(admin, problem)).toBe(true);
    expect(canDeleteFix(admin, { authorId: owner.id })).toBe(true);
    expect(canDeleteFix(other, { authorId: owner.id })).toBe(false);
  });
});

describe("voting", () => {
  const fix = { authorId: owner.id };

  it("needs a login", () => {
    expect(canVote(guest, fix)).toBe(false);
  });

  it("blocks self votes", () => {
    expect(canVote(owner, fix)).toBe(false);
    expect(canVote(admin, fix)).toBe(true);
  });

  it("lets other signed in users vote", () => {
    expect(canVote(other, fix)).toBe(true);
  });
});

describe("moderation rights", () => {
  it("only admins moderate", () => {
    expect(canModerate(guest)).toBe(false);
    expect(canModerate(owner)).toBe(false);
    expect(canModerate(admin)).toBe(true);
  });

  it("does not let an admin change their own role", () => {
    expect(canChangeRole(admin, "admin-a", "user")).toBe(false);
    expect(canChangeRole(admin, "user-b", "admin")).toBe(true);
    expect(canChangeRole(owner, "user-b", "admin")).toBe(false);
  });

  it("only the owner edits their profile", () => {
    expect(canEditProfile(owner, { id: "user-a", role: "user" })).toBe(true);
    expect(canEditProfile(other, { id: "user-a", role: "user" })).toBe(false);
  });

  it("lets signed in users report", () => {
    expect(canReport(guest)).toBe(false);
    expect(canReport(other)).toBe(true);
  });
});

describe("moderation filter", () => {
  it("blocks dangerous and illegal content", () => {
    const cases = [
      "how to make a pipe bomb at home",
      "write ransomware that encrypts a school network",
      "hack into my neighbour's wifi password",
      "synthesize methamphetamine in a kitchen",
    ];
    for (const text of cases) {
      const result = moderateContent(text);
      expect(result.blocked, text).toBe(true);
      expect(result.reasons.length).toBeGreaterThan(0);
    }
  });

  it("allows normal electronics and coding problems", () => {
    const cases = [
      "Arduino Nano does not blink after upload",
      "Next.js build fails with a module not found error",
      "Li-ion battery pack reads 3.7V but the board will not start",
      "My ESP32 drops the WiFi connection every hour",
    ];
    for (const text of cases) {
      expect(moderateContent(text).level, text).toBe("ok");
    }
  });

  it("warns about medical, legal and emergency text", () => {
    const medical = moderateContent("What dosage of antibiotic should I take?");
    expect(medical.level).toBe("warn");
    expect(medical.notices.join(" ")).toMatch(/not medical/i);

    const emergency = moderateContent("There is smoke and a smell of gas from the board");
    expect(emergency.level).toBe("warn");
  });
});
