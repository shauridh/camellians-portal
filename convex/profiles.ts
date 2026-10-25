import { v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import {
  currentIdentity,
  currentUserDocId,
  requireAdmin,
  requireProfile,
} from "./lib/access";
import { optionalText, requireText } from "./lib/validate";

const ADMIN_UNIT = "Pengurus Cluster Camellia";
const NO_HOUSE = "Belum memilih rumah";

function nameFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "";
  const cleaned = local.replace(/[._-]+/g, " ").trim();
  return cleaned || "Warga Camellia";
}

/** Username awal hanya saran; warga boleh menggantinya di Profil. */
function defaultUsername(email: string, name: string): string {
  const source = (name || email.split("@")[0] || "warga").toLowerCase();
  const slug = source
    .normalize("NFKD")
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "")
    .slice(0, 24);
  return slug.length >= 3 ? slug : "warga";
}

async function profileForUser(ctx: QueryCtx | MutationCtx, userId: Id<"users">) {
  return await ctx.db
    .query("profiles")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .unique();
}

function toUser(profile: Awaited<ReturnType<typeof profileForUser>>) {
  if (!profile) throw new Error("Profil tidak ditemukan.");
  return {
    id: profile.userId,
    name: profile.name,
    email: profile.email,
    ...(profile.username ? { username: profile.username } : {}),
    ...(profile.phone ? { phone: profile.phone } : {}),
    role: profile.role,
    unit: profile.unit,
    joinedAt: profile._creationTime
      ? new Date(profile._creationTime).toISOString().slice(0, 10)
      : "",
    ...(profile.householdId ? { householdId: profile.householdId } : {}),
  };
}

export const admins = query({
  args: {},
  handler: async (ctx) => {
    await requireProfile(ctx);
    const rows = await ctx.db
      .query("profiles")
      .withIndex("by_role", (q) => q.eq("role", "admin"))
      .take(100);
    return rows.map((profile) => ({
      id: profile.userId,
      name: profile.name,
      email: profile.email,
      ...(profile.username ? { username: profile.username } : {}),
      ...(profile.phone ? { phone: profile.phone } : {}),
      role: "admin" as const,
      unit: profile.unit,
      joinedAt: profile._creationTime
        ? new Date(profile._creationTime).toISOString().slice(0, 10)
        : "",
      ...(profile.householdId ? { householdId: profile.householdId } : {}),
    }));
  },
});

/**
 * Daftar akun terdaftar untuk pengurus: dipakai tombol “Jadikan pengurus” dan
 * untuk melihat siapa saja yang sudah mendaftar tapi belum punya rumah.
 */
export const accounts = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const rows = await ctx.db.query("profiles").take(500);
    return rows
      .map((profile) => ({
        profileId: profile._id,
        name: profile.name,
        username: profile.username ?? "",
        email: profile.email,
        role: profile.role,
        unit: profile.unit,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  },
});

export const me = query({
  args: {},
  handler: async (ctx) => {
    const userId = await currentUserDocId(ctx);
    if (userId === null) return null;
    const profile = await profileForUser(ctx, userId);
    if (!profile) return null;
    return toUser(profile);
  },
});

export const ensure = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await currentIdentity(ctx);
    if (!identity) throw new Error("Sesi tidak valid.");

    let userId = await currentUserDocId(ctx);
    if (userId === null) {
      // Akun lama (sebelum Clerk) mungkin sudah punya baris `users` dengan email
      // yang sama; pakai ulang agar riwayat transaksi rumah tetap menempel.
      const legacy = identity.email
        ? await ctx.db
            .query("users")
            .withIndex("email", (q) => q.eq("email", identity.email))
            .unique()
        : null;
      if (legacy) {
        userId = legacy._id;
      } else {
        userId = await ctx.db.insert("users", {
          ...(identity.email ? { email: identity.email } : {}),
          ...(identity.name ? { name: identity.name } : {}),
        });
      }
      await ctx.db.insert("clerkUsers", { subject: identity.subject, userId });
    }

    const existing = await profileForUser(ctx, userId);
    if (existing) {
      // Profil yang dibuat sebelum token Clerk memuat klaim `email`/`name` bisa
      // kosong. Isi hanya yang kosong agar perubahan warga tidak tertimpa.
      const patch: Partial<typeof existing> = {};
      if (!existing.email && identity.email) patch.email = identity.email;
      if (!existing.name && identity.name) patch.name = identity.name;
      if (!existing.username && (identity.email || identity.name)) {
        patch.username = defaultUsername(identity.email, identity.name);
      }
      if (Object.keys(patch).length > 0) await ctx.db.patch(existing._id, patch);
      return existing._id;
    }

    // Akun baru selalu mulai sebagai warga biasa.
    return await ctx.db.insert("profiles", {
      userId,
      name: identity.name || nameFromEmail(identity.email),
      email: identity.email,
      username: defaultUsername(identity.email, identity.name),
      role: "warga",
      unit: NO_HOUSE,
    });
  },
});

export const updateProfile = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { profile } = await requireProfile(ctx);
    const name = requireText(args.name, "Nama", 120);
    const email = requireText(args.email, "Email", 160).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Format email belum benar.");
    }
    const phone = optionalText(args.phone, 32);

    const duplicate = await ctx.db
      .query("profiles")
      .filter((q) => q.eq(q.field("email"), email))
      .first();
    if (duplicate && duplicate._id !== profile._id) {
      throw new Error("Email sudah dipakai akun lain.");
    }

    await ctx.db.patch(profile._id, {
      name,
      email,
      ...(phone ? { phone } : { phone: undefined }),
    });
  },
});

/**
 * Username hanya nama tampilan: bebas diubah dan tidak dipakai untuk masuk.
 * Karena itu tidak wajib unik, tetapi formatnya dibatasi agar tidak merusak UI.
 */
export const updateUsername = mutation({
  args: { username: v.string() },
  handler: async (ctx, { username }) => {
    const { profile } = await requireProfile(ctx);
    const clean = username.trim();
    if (clean.length < 3) throw new Error("Username minimal 3 karakter.");
    if (clean.length > 24) throw new Error("Username maksimal 24 karakter.");
    if (!/^[A-Za-z0-9._-]+$/.test(clean)) {
      throw new Error("Username hanya boleh huruf, angka, titik, garis bawah, dan tanda hubung.");
    }
    await ctx.db.patch(profile._id, { username: clean });
    return clean;
  },
});

async function promoteProfileByEmail(
  ctx: MutationCtx,
  email: string,
  name?: string,
): Promise<{ email: string; role: "admin" }> {
  const target = email.trim().toLowerCase();
  const profile = await ctx.db
    .query("profiles")
    .filter((q) => q.eq(q.field("email"), target))
    .first();
  if (!profile) {
    throw new Error(`Akun ${target} belum pernah mendaftar di portal.`);
  }
  if (profile.role === "admin") throw new Error("Akun ini sudah menjadi pengurus.");

  await ctx.db.patch(profile._id, {
    role: "admin",
    ...(name && name.trim() ? { name: name.trim() } : {}),
    unit: ADMIN_UNIT,
  });
  return { email: target, role: "admin" };
}

/**
 * Bootstrap pengurus pertama. Jalankan lewat
 * `npx convex run profiles:grantAdminByEmail '{"email":"…"}' --prod` (atau tanpa
 * `--prod` untuk dev) setelah akun itu mendaftar lewat aplikasi.
 */
export const grantAdminByEmail = internalMutation({
  args: { email: v.string() },
  handler: async (ctx, { email }) => promoteProfileByEmail(ctx, email),
});

/** Pengurus menjadikan warga terdaftar sebagai pengurus dari halaman Warga. */
export const promoteByEmail = mutation({
  args: { name: v.string(), email: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const email = requireText(args.email, "Email", 160).toLowerCase();
    return await promoteProfileByEmail(ctx, email, args.name);
  },
});
