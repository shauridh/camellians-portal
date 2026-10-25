import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin, requireProfile } from "./lib/access";
import { claimWriteKey } from "./lib/idempotency";
import { requireText } from "./lib/validate";

function parseCloseTime(closesAt: string | undefined): number | null {
  if (!closesAt) return null;
  const time = new Date(closesAt).getTime();
  if (Number.isNaN(time)) throw new Error("Batas waktu poling tidak valid.");
  return time;
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireProfile(ctx);
    const rows = await ctx.db
      .query("polls")
      .withIndex("by_createdAt")
      .order("desc")
      .take(100);

    return await Promise.all(
      rows.map(async (poll) => {
        const votes = await ctx.db
          .query("pollVotes")
          .withIndex("by_poll", (q) => q.eq("pollId", poll._id))
          .take(2000);
        return {
          ...poll,
          id: poll._id,
          votes: votes.map((vote) => ({
            userId: vote.userId,
            optionId: vote.optionId,
            votedAt: vote.votedAt,
          })),
        };
      }),
    );
  },
});

export const create = mutation({
  args: {
    question: v.string(),
    description: v.string(),
    options: v.array(v.string()),
    closesAt: v.optional(v.string()),
    clientKey: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId, profile } = await requireAdmin(ctx);
    if (!(await claimWriteKey(ctx, userId, "polls.create", args.clientKey))) return;
    const question = requireText(args.question, "Pertanyaan", 200);
    const description = args.description.trim().slice(0, 800);
    const labels = args.options.map((option) => option.trim()).filter(Boolean);
    if (labels.length < 2) throw new Error("Poling membutuhkan minimal dua opsi.");
    if (labels.length > 6) throw new Error("Poling maksimal enam opsi.");
    if (new Set(labels).size !== labels.length) {
      throw new Error("Opsi poling tidak boleh sama.");
    }
    const closesAt = args.closesAt?.trim() || undefined;
    parseCloseTime(closesAt);

    const stamp = Date.now();
    return await ctx.db.insert("polls", {
      question,
      description,
      options: labels.map((label, index) => ({ id: `opt_${stamp}_${index}`, label })),
      status: "aktif",
      ...(closesAt ? { closesAt } : {}),
      createdAt: stamp,
      createdByName: profile.name,
    });
  },
});

export const vote = mutation({
  args: {
    pollId: v.id("polls"),
    optionId: v.string(),
  },
  handler: async (ctx, args) => {
    const { userId } = await requireProfile(ctx);
    const poll = await ctx.db.get(args.pollId);
    if (!poll) throw new Error("Poling tidak ditemukan.");
    if (poll.status !== "aktif") throw new Error("Poling ini sudah ditutup.");

    const closeTime = parseCloseTime(poll.closesAt);
    if (closeTime !== null && closeTime <= Date.now()) {
      throw new Error("Batas waktu poling sudah lewat.");
    }
    if (!poll.options.some((option) => option.id === args.optionId)) {
      throw new Error("Opsi poling tidak ditemukan.");
    }

    const existing = await ctx.db
      .query("pollVotes")
      .withIndex("by_poll_user", (q) =>
        q.eq("pollId", args.pollId).eq("userId", userId),
      )
      .unique();
    if (existing) throw new Error("Anda sudah memilih pada poling ini.");

    return await ctx.db.insert("pollVotes", {
      pollId: args.pollId,
      userId,
      optionId: args.optionId,
      votedAt: Date.now(),
    });
  },
});

export const setStatus = mutation({
  args: {
    pollId: v.id("polls"),
    status: v.union(v.literal("aktif"), v.literal("selesai")),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const poll = await ctx.db.get(args.pollId);
    if (!poll) throw new Error("Poling tidak ditemukan.");

    if (args.status === "selesai") {
      await ctx.db.patch(args.pollId, { status: "selesai" });
      return;
    }

    const currentClose = parseCloseTime(poll.closesAt);
    const stillOpen = currentClose !== null && currentClose > Date.now();
    await ctx.db.patch(args.pollId, {
      status: "aktif",
      closesAt: stillOpen
        ? poll.closesAt
        : new Date(Date.now() + 7 * 86_400_000).toISOString(),
    });
  },
});

export const remove = mutation({
  args: { pollId: v.id("polls") },
  handler: async (ctx, { pollId }) => {
    await requireAdmin(ctx);
    const poll = await ctx.db.get(pollId);
    if (!poll) throw new Error("Poling tidak ditemukan.");

    const votes = await ctx.db
      .query("pollVotes")
      .withIndex("by_poll", (q) => q.eq("pollId", pollId))
      .take(2000);
    for (const vote of votes) await ctx.db.delete(vote._id);
    await ctx.db.delete(pollId);
  },
});
