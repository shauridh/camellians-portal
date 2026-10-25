import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin, requireProfile } from "./lib/access";
import { claimWriteKey } from "./lib/idempotency";
import { optionalText, requireAmount, requireISODate } from "./lib/validate";
import { readSettings } from "./settings";

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export const deposits = query({
  // Pengurus di mode warga melihat setoran rumahnya sendiri; `asWarga` hanya
  // mempersempit cakupan, tidak menambah hak akses.
  args: { asWarga: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    const { profile } = await requireProfile(ctx);
    const householdId = profile.householdId;
    const rows =
      profile.role === "admin" && !args.asWarga
        ? await ctx.db.query("deposits").withIndex("by_date").order("desc").take(500)
        : householdId
          ? await ctx.db
              .query("deposits")
              .withIndex("by_household", (q) => q.eq("householdId", householdId))
              .take(500)
          : [];

    return rows
      .slice()
      .sort((a, b) => {
        if (a.date !== b.date) return a.date < b.date ? 1 : -1;
        return b.createdAt - a.createdAt;
      })
      .map((row) => ({ ...row, id: row._id }));
  },
});

export const leaderboard = query({
  args: {},
  handler: async (ctx) => {
    await requireProfile(ctx);
    const settings = await readSettings(ctx);
    const households = await ctx.db.query("households").take(1000);
    const deposits = await ctx.db.query("deposits").withIndex("by_date").take(5000);

    const totals = new Map<
      string,
      { minyakMl: number; botolGr: number; value: number; entries: number }
    >();
    for (const deposit of deposits) {
      if (deposit.status !== "terverifikasi") continue;
      const current = totals.get(deposit.householdId) ?? {
        minyakMl: 0,
        botolGr: 0,
        value: 0,
        entries: 0,
      };
      current.minyakMl += deposit.minyakMl;
      current.botolGr += deposit.botolGr;
      current.value +=
        (deposit.minyakMl / 1000) * settings.minyakPerLiter +
        (deposit.botolGr / 1000) * settings.botolPerKg;
      current.entries += 1;
      totals.set(deposit.householdId, current);
    }

    return households
      .map((household) => {
        const total = totals.get(household._id);
        return {
          householdId: household._id,
          address: household.address,
          minyakLiter: round2((total?.minyakMl ?? 0) / 1000),
          botolKg: round2((total?.botolGr ?? 0) / 1000),
          totalValue: Math.round(total?.value ?? 0),
          entries: total?.entries ?? 0,
        };
      })
      .sort((a, b) => {
        if (b.totalValue !== a.totalValue) return b.totalValue - a.totalValue;
        return a.address.localeCompare(b.address, "id", { numeric: true });
      });
  },
});

export const createDeposit = mutation({
  args: {
    date: v.string(),
    minyakMl: v.number(),
    botolGr: v.number(),
    note: v.optional(v.string()),
    householdId: v.optional(v.id("households")),
    clientKey: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId, profile } = await requireProfile(ctx);
    if (!(await claimWriteKey(ctx, userId, "waste.createDeposit", args.clientKey))) return;
    const targetId = profile.role === "admin" ? args.householdId : profile.householdId;
    if (!targetId) {
      throw new Error("Akun Anda belum terhubung ke rumah.");
    }
    if (profile.role !== "admin" && args.householdId && args.householdId !== profile.householdId) {
      throw new Error("Anda hanya dapat mencatat setoran untuk rumah sendiri.");
    }
    const household = await ctx.db.get(targetId);
    if (!household) throw new Error("Rumah tidak ditemukan.");

    const date = requireISODate(args.date);
    const minyakMl = Math.round(args.minyakMl || 0);
    const botolGr = Math.round(args.botolGr || 0);
    if (!Number.isFinite(minyakMl) || !Number.isFinite(botolGr) || minyakMl < 0 || botolGr < 0) {
      throw new Error("Volume dan berat setoran tidak valid.");
    }
    if (minyakMl <= 0 && botolGr <= 0) {
      throw new Error("Isi minimal salah satu: minyak atau botol plastik.");
    }
    if (minyakMl > 200_000) throw new Error("Minyak maksimal 200 liter per setoran.");
    if (botolGr > 200_000) throw new Error("Botol maksimal 200 kg per setoran.");
    const note = optionalText(args.note, 240);

    return await ctx.db.insert("deposits", {
      householdId: household._id,
      householdLabel: household.address,
      recordedById: userId,
      recordedByName: profile.name,
      date,
      minyakMl,
      botolGr,
      status: "terverifikasi",
      ...(note ? { note } : {}),
      createdAt: Date.now(),
    });
  },
});

export const setDepositStatus = mutation({
  args: {
    id: v.id("deposits"),
    status: v.union(
      v.literal("menunggu"),
      v.literal("terverifikasi"),
      v.literal("ditolak"),
    ),
  },
  handler: async (ctx, { id, status }) => {
    await requireAdmin(ctx);
    const deposit = await ctx.db.get(id);
    if (!deposit) throw new Error("Setoran tidak ditemukan.");
    await ctx.db.patch(id, { status });
  },
});

/** Pengurus menjual limbah secara manual; hasilnya masuk kas warga. */
export const recordSale = mutation({
  args: {
    date: v.string(),
    minyakMl: v.number(),
    botolGr: v.number(),
    amount: v.number(),
    note: v.optional(v.string()),
    clientKey: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId, profile } = await requireAdmin(ctx);
    if (!(await claimWriteKey(ctx, userId, "waste.recordSale", args.clientKey))) return;
    const date = requireISODate(args.date);
    const amount = requireAmount(args.amount, "Nominal penjualan");
    const minyakMl = Math.max(0, Math.round(args.minyakMl || 0));
    const botolGr = Math.max(0, Math.round(args.botolGr || 0));
    if (minyakMl <= 0 && botolGr <= 0) {
      throw new Error("Isi volume minyak atau berat botol yang dijual.");
    }
    const note = optionalText(args.note, 240);
    const parts = [
      minyakMl > 0 ? `${round2(minyakMl / 1000)} L minyak` : null,
      botolGr > 0 ? `${round2(botolGr / 1000)} kg botol` : null,
    ].filter(Boolean);

    return await ctx.db.insert("kas", {
      date,
      kind: "masuk",
      category: "Penjualan Limbah",
      description: `Penjualan ${parts.join(" & ")}`,
      amount,
      status: "terverifikasi",
      method: "tunai",
      ...(note ? { note } : {}),
      createdById: userId,
      createdByName: profile.name,
      createdAt: Date.now(),
      verifiedByName: profile.name,
      verifiedAt: Date.now(),
    });
  },
});
