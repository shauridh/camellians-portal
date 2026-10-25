import type { Doc } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

type Ctx = QueryCtx | MutationCtx;

export const ADMIN_ONLY_MESSAGE = "Aksi ini hanya dapat dilakukan pengurus/admin RW.";

export interface CurrentProfile {
  userId: Doc<"profiles">["userId"];
  profile: Doc<"profiles">;
}

export interface Identity {
  /** Clerk user id. Stabil selama akun Clerk-nya sama. */
  subject: string;
  email: string;
  name: string;
}

/**
 * Identitas Clerk yang sedang masuk. Token diverifikasi Convex memakai issuer
 * Clerk (lihat `auth.config.ts`), jadi `subject` tidak bisa dipalsukan klien.
 */
export async function currentIdentity(ctx: Ctx): Promise<Identity | null> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return null;
  return {
    subject: identity.subject,
    email: (identity.email ?? "").trim().toLowerCase(),
    name: (identity.name ?? "").trim(),
  };
}

/** Baris `users` yang sudah dipetakan ke identitas Clerk ini, bila ada. */
export async function currentUserDocId(
  ctx: Ctx,
): Promise<Doc<"users">["_id"] | null> {
  const identity = await currentIdentity(ctx);
  if (!identity) return null;
  const link = await ctx.db
    .query("clerkUsers")
    .withIndex("by_subject", (q) => q.eq("subject", identity.subject))
    .unique();
  return link?.userId ?? null;
}

export async function currentProfile(ctx: Ctx): Promise<CurrentProfile | null> {
  const userId = await currentUserDocId(ctx);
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
