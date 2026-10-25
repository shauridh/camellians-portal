import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin, requireProfile } from "./lib/access";
import { claimWriteKey } from "./lib/idempotency";
import { optionalText, requireISODate, requireText } from "./lib/validate";

const COVERS = ["teal", "amber", "indigo", "rose", "slate"] as const;

function pickCover(seed: string): string {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) % 997;
  }
  return COVERS[hash % COVERS.length];
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireProfile(ctx);
    const rows = await ctx.db.query("gallery").withIndex("by_date").order("desc").take(200);
    return rows.map((row) => ({ ...row, id: row._id }));
  },
});

export const create = mutation({
  args: {
    title: v.string(),
    date: v.string(),
    category: v.string(),
    description: v.string(),
    imageUrl: v.optional(v.string()),
    clientKey: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId } = await requireAdmin(ctx);
    if (!(await claimWriteKey(ctx, userId, "gallery.create", args.clientKey))) return;
    const title = requireText(args.title, "Judul album", 140);
    const date = requireISODate(args.date);
    const category = requireText(args.category, "Kategori", 60);
    const description = requireText(args.description, "Deskripsi", 1500);
    const imageUrl = optionalText(args.imageUrl, 600);

    return await ctx.db.insert("gallery", {
      title,
      date,
      category,
      description,
      ...(imageUrl ? { imageUrl } : {}),
      cover: pickCover(`${title}-${date}`),
    });
  },
});

export const update = mutation({
  args: {
    id: v.id("gallery"),
    title: v.string(),
    date: v.string(),
    category: v.string(),
    description: v.string(),
    imageUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const existing = await ctx.db.get(args.id);
    if (!existing) throw new Error("Album tidak ditemukan.");
    const imageUrl = optionalText(args.imageUrl, 600);

    await ctx.db.patch(args.id, {
      title: requireText(args.title, "Judul album", 140),
      date: requireISODate(args.date),
      category: requireText(args.category, "Kategori", 60),
      description: requireText(args.description, "Deskripsi", 1500),
      imageUrl: imageUrl ?? "",
    });
  },
});

export const remove = mutation({
  args: { id: v.id("gallery") },
  handler: async (ctx, { id }) => {
    await requireAdmin(ctx);
    const existing = await ctx.db.get(id);
    if (!existing) throw new Error("Album tidak ditemukan.");
    await ctx.db.delete(id);
  },
});
