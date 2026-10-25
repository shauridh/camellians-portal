import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { modifyAccountCredentials, retrieveAccount } from "@convex-dev/auth/server";
import { action, internalMutation, internalQuery, mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { requireAdmin, requireProfile } from "./lib/access";
import { optionalText, requireText } from "./lib/validate";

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

export const me = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;
    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    if (!profile) return null;
    return {
      id: profile.userId,
      name: profile.name,
      email: profile.email,
      ...(profile.phone ? { phone: profile.phone } : {}),
      role: profile.role,
      unit: profile.unit,
      joinedAt: profile._creationTime
        ? new Date(profile._creationTime).toISOString().slice(0, 10)
        : "",
      ...(profile.householdId ? { householdId: profile.householdId } : {}),
    };
  },
});

export const ensure = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) throw new Error("Sesi tidak valid.");

    const existing = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    if (existing) return existing._id;

    const authUser = await ctx.db.get(userId);
    const email = authUser?.email ?? "";
    const fallbackName = email ? email.split("@")[0] : "Warga Camellia";
    const name = authUser?.name?.trim() || fallbackName;

    // New accounts always start with the minimum role.
    return await ctx.db.insert("profiles", {
      userId,
      name,
      email,
      role: "warga",
      unit: "Belum memilih rumah",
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
 * One-off admin bootstrap. Run from the Convex dashboard or with
 * `npx convex run profiles:grantAdminByEmail '{"email":"admin@contoh.id"}'`.
 */
export const grantAdminByEmail = internalMutation({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    const target = email.trim().toLowerCase();
    const users = await ctx.db.query("users").collect();
    const authUser = users.find((user) => user.email?.toLowerCase() === target);
    if (!authUser) {
      throw new Error(`Akun dengan email ${target} belum pernah mendaftar di portal.`);
    }

    const existing = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", authUser._id))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, { role: "admin" });
      return { email: target, role: "admin" as const };
    }

    await ctx.db.insert("profiles", {
      userId: authUser._id,
      name: authUser.name?.trim() || target.split("@")[0],
      email: authUser.email ?? target,
      role: "admin",
      unit: "Pengurus Cluster Camellia",
    });
    return { email: target, role: "admin" as const };
  },
});

/** Pengurus menambahkan pengurus lain dari akun yang sudah terdaftar. */
export const promoteByEmail = mutation({
  args: { name: v.string(), email: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const email = requireText(args.email, "Email", 160).toLowerCase();
    const users = await ctx.db.query("users").collect();
    const authUser = users.find((user) => user.email?.toLowerCase() === email);
    if (!authUser) {
      throw new Error("Akun dengan email tersebut belum mendaftar di portal.");
    }
    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_user", (q) => q.eq("userId", authUser._id))
      .unique();
    if (!profile) throw new Error("Profil akun belum siap. Minta pengguna masuk sekali lagi.");
    if (profile.role === "admin") throw new Error("Akun ini sudah menjadi pengurus.");

    await ctx.db.patch(profile._id, {
      role: "admin",
      name: args.name.trim() || profile.name,
      unit: "Pengurus Cluster Camellia",
    });
  },
});

export const myEmail = internalQuery({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;
    const user = await ctx.db.get(userId);
    return user?.email ?? null;
  },
});

/** Ubah kata sandi setelah memverifikasi kata sandi saat ini. */
export const changePassword = action({
  args: { currentPassword: v.string(), newPassword: v.string() },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) throw new Error("Silakan masuk terlebih dahulu.");
    if (args.newPassword.length < 8) {
      throw new Error("Kata sandi baru minimal 8 karakter.");
    }
    const email = await ctx.runQuery(internal.profiles.myEmail, {});
    if (!email) throw new Error("Email akun tidak ditemukan.");

    try {
      await retrieveAccount(ctx, {
        provider: "password",
        account: { id: email, secret: args.currentPassword },
      });
    } catch {
      throw new Error("Kata sandi saat ini tidak cocok.");
    }

    await modifyAccountCredentials(ctx, {
      provider: "password",
      account: { id: email, secret: args.newPassword },
    });
  },
});
