import { getAuthUserId } from "@convex-dev/auth/server";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

type Ctx = QueryCtx | MutationCtx;

export const ADMIN_ONLY_MESSAGE = "Aksi ini hanya dapat dilakukan pengurus/admin RW.";

export interface CurrentProfile {
  userId: Doc<"profiles">["userId"];
  profile: Doc<"profiles">;
}

export async function currentProfile(ctx: Ctx): Promise<CurrentProfile | null> {
  const userId = await getAuthUserId(ctx);
  if (userId === null) return null;
  const profile = await ctx.db
    .query("profiles")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .unique();
  if (!profile) return null;
  return { userId, profile };
}

export async function requireProfile(ctx: Ctx): Promise<CurrentProfile> {
  const current = await currentProfile(ctx);
  if (!current) {
    throw new Error("Silakan masuk terlebih dahulu. Sesi tidak ditemukan atau profil belum siap.");
  }
  return current;
}

export async function requireAdmin(ctx: Ctx): Promise<CurrentProfile> {
  const current = await requireProfile(ctx);
  if (current.profile.role !== "admin") throw new Error(ADMIN_ONLY_MESSAGE);
  return current;
}
