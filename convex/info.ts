import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin, requireProfile } from "./lib/access";
import { claimWriteKey } from "./lib/idempotency";
import { requireText } from "./lib/validate";

const category = v.union(
  v.literal("Pengumuman"),
  v.literal("Kesehatan"),
  v.literal("Keamanan"),
  v.literal("Pembangunan"),
  v.literal("Lingkungan"),
);

function todayISO(): string {
  const now = new Date();
  const month = `${now.getMonth() + 1}`.padStart(2, "0");
  const day = `${now.getDate()}`.padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireProfile(ctx);
    const rows = await ctx.db
      .query("posts")
      .withIndex("by_publishedAt")
      .order("desc")
      .take(200);
    return rows.map((row) => ({ ...row, id: row._id }));
  },
});

export const create = mutation({
  args: {
    title: v.string(),
    category,
    excerpt: v.string(),
    body: v.string(),
    pinned: v.boolean(),
    clientKey: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId, profile } = await requireAdmin(ctx);
    if (!(await claimWriteKey(ctx, userId, "info.create", args.clientKey))) return;
    const title = requireText(args.title, "Judul", 160);
    const excerpt = requireText(args.excerpt, "Ringkasan", 240);
    const body = requireText(args.body, "Isi informasi", 8000);

    return await ctx.db.insert("posts", {
      title,
      category: args.category,
      excerpt,
      body,
      publishedAt: todayISO(),
      pinned: args.pinned,
      author: profile.name,
    });
  },
});

export const update = mutation({
  args: {
    id: v.id("posts"),
    title: v.string(),
    category,
    excerpt: v.string(),
    body: v.string(),
    pinned: v.boolean(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const existing = await ctx.db.get(args.id);
    if (!existing) throw new Error("Informasi tidak ditemukan.");
    await ctx.db.patch(args.id, {
      title: requireText(args.title, "Judul", 160),
      category: args.category,
      excerpt: requireText(args.excerpt, "Ringkasan", 240),
      body: requireText(args.body, "Isi informasi", 8000),
      pinned: args.pinned,
    });
  },
});

export const remove = mutation({
  args: { id: v.id("posts") },
  handler: async (ctx, { id }) => {
    await requireAdmin(ctx);
    const existing = await ctx.db.get(id);
    if (!existing) throw new Error("Informasi tidak ditemukan.");
    await ctx.db.delete(id);
  },
});
