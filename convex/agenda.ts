import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin, requireProfile } from "./lib/access";
import { claimWriteKey } from "./lib/idempotency";
import {
  requireISODate,
  requireText,
  requireTime,
  requireTimeOrder,
} from "./lib/validate";

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireProfile(ctx);
    const rows = await ctx.db.query("agenda").withIndex("by_date").order("asc").take(300);
    return await Promise.all(
      rows.map(async (row) => {
        const rsvps = await ctx.db
          .query("rsvps")
          .withIndex("by_agenda", (q) => q.eq("agendaId", row._id))
          .take(300);
        return {
          ...row,
          id: row._id,
          rsvps: rsvps.map((rsvp) => ({
            userId: rsvp.userId,
            name: rsvp.name,
            attending: rsvp.attending,
            guestCount: rsvp.guestCount,
          })),
        };
      }),
    );
  },
});

export const create = mutation({
  args: {
    title: v.string(),
    date: v.string(),
    startTime: v.string(),
    endTime: v.string(),
    location: v.string(),
    description: v.string(),
    category: v.string(),
    clientKey: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId } = await requireAdmin(ctx);
    if (!(await claimWriteKey(ctx, userId, "agenda.create", args.clientKey))) return;
    const date = requireISODate(args.date);
    const startTime = requireTime(args.startTime, "Jam mulai");
    const endTime = requireTime(args.endTime, "Jam selesai");
    requireTimeOrder(startTime, endTime);
    const title = requireText(args.title, "Nama kegiatan", 160);
    const location = requireText(args.location, "Lokasi", 160);
    const description = requireText(args.description, "Deskripsi", 2000);
    const category = requireText(args.category, "Kategori", 60);

    return await ctx.db.insert("agenda", {
      title,
      date,
      startTime,
      endTime,
      location,
      description,
      category,
    });
  },
});

export const update = mutation({
  args: {
    id: v.id("agenda"),
    title: v.string(),
    date: v.string(),
    startTime: v.string(),
    endTime: v.string(),
    location: v.string(),
    description: v.string(),
    category: v.string(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const existing = await ctx.db.get(args.id);
    if (!existing) throw new Error("Agenda tidak ditemukan.");
    const date = requireISODate(args.date);
    const startTime = requireTime(args.startTime, "Jam mulai");
    const endTime = requireTime(args.endTime, "Jam selesai");
    requireTimeOrder(startTime, endTime);

    await ctx.db.patch(args.id, {
      title: requireText(args.title, "Nama kegiatan", 160),
      date,
      startTime,
      endTime,
      location: requireText(args.location, "Lokasi", 160),
      description: requireText(args.description, "Deskripsi", 2000),
      category: requireText(args.category, "Kategori", 60),
    });
  },
});

export const remove = mutation({
  args: { id: v.id("agenda") },
  handler: async (ctx, { id }) => {
    await requireAdmin(ctx);
    const existing = await ctx.db.get(id);
    if (!existing) throw new Error("Agenda tidak ditemukan.");

    const rsvps = await ctx.db
      .query("rsvps")
      .withIndex("by_agenda", (q) => q.eq("agendaId", id))
      .take(300);
    for (const rsvp of rsvps) await ctx.db.delete(rsvp._id);
    await ctx.db.delete(id);
  },
});

export const setRsvp = mutation({
  args: {
    agendaId: v.id("agenda"),
    attending: v.boolean(),
    guestCount: v.number(),
  },
  handler: async (ctx, args) => {
    const { userId, profile } = await requireProfile(ctx);
    const agenda = await ctx.db.get(args.agendaId);
    if (!agenda) throw new Error("Agenda tidak ditemukan.");

    const guestCount = Math.max(0, Math.min(10, Math.round(args.guestCount)));
    const existing = await ctx.db
      .query("rsvps")
      .withIndex("by_agenda_user", (q) =>
        q.eq("agendaId", args.agendaId).eq("userId", userId),
      )
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, {
        name: profile.name,
        attending: args.attending,
        guestCount,
      });
      return existing._id;
    }

    return await ctx.db.insert("rsvps", {
      agendaId: args.agendaId,
      userId,
      name: profile.name,
      attending: args.attending,
      guestCount,
    });
  },
});
