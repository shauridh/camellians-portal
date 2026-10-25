import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin, requireProfile } from "./lib/access";
import { claimWriteKey } from "./lib/idempotency";
import {
  optionalText,
  requireAmount,
  requireISODate,
  requireText,
} from "./lib/validate";
import { readSettings } from "./settings";

function monthLabel(period: string): string {
  const [year, month] = period.split("-").map(Number);
  if (!year || !month || month < 1 || month > 12) return period;
  return new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(
    new Date(year, month - 1, 1),
  );
}

export const list = query({
  // `asWarga` hanya dapat mempersempit: akun pengurus yang sedang di mode warga
  // melihat mutasi rumahnya sendiri seperti warga biasa.
  args: { asWarga: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    const { profile } = await requireProfile(ctx);
    const rows = await ctx.db.query("kas").withIndex("by_date").order("desc").take(1000);

    if (profile.role === "admin" && !args.asWarga) {
      return rows.map((row) => ({ ...row, id: row._id }));
    }

    return rows
      .filter(
        (row) =>
          row.status === "terverifikasi" ||
          (profile.householdId && row.householdId === profile.householdId),
      )
      .map((row) => {
        const own = profile.householdId && row.householdId === profile.householdId;
        if (own) return { ...row, id: row._id };
        return {
          ...row,
          id: row._id,
          householdId: undefined,
          householdLabel: undefined,
          createdByName: "Warga",
        };
      });
  },
});

export const create = mutation({
  args: {
    date: v.string(),
    kind: v.union(v.literal("masuk"), v.literal("keluar")),
    category: v.string(),
    description: v.string(),
    amount: v.number(),
    method: v.optional(v.union(v.literal("tunai"), v.literal("transfer"))),
    note: v.optional(v.string()),
    proof: v.optional(v.string()),
    householdId: v.optional(v.id("households")),
    clientKey: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId, profile } = await requireAdmin(ctx);
    // Claimed before validation: a replayed write returns early instead of
    // tripping over the duplicate checks below, and a validation failure rolls
    // the claim back with the rest of the transaction.
    if (!(await claimWriteKey(ctx, userId, "kas.create", args.clientKey))) return;
    const date = requireISODate(args.date);
    const category = requireText(args.category, "Kategori", 80);
    const description = requireText(args.description, "Keterangan", 240);
    const amount = requireAmount(args.amount);
    const note = optionalText(args.note, 300);
    const proof = optionalText(args.proof, 300);

    const isIuran = args.kind === "masuk" && category.toLowerCase() === "iuran warga";
    // Periode mengikuti tanggal transaksi agar pencatatan iuran lama tetap
    // dikenali sebagai bulan yang sudah lunas.
    const period = date.slice(0, 7);
    let householdLabel: string | undefined;
    if (isIuran) {
      if (!args.householdId) {
        throw new Error("Pilih rumah pembayar iuran.");
      }
      const household = await ctx.db.get(args.householdId);
      if (!household) throw new Error("Rumah pembayar tidak ditemukan.");
      householdLabel = household.address;

      const existing = await ctx.db
        .query("kas")
        .withIndex("by_household", (q) => q.eq("householdId", args.householdId!))
        .take(500);
      const duplicate = existing.find(
        (row) =>
          row.period === period &&
          row.category === "Iuran Warga" &&
          row.status !== "ditolak",
      );
      if (duplicate) {
        throw new Error(
          duplicate.status === "menunggu"
            ? "Iuran bulan ini sedang menunggu verifikasi pengurus."
            : "Iuran rumah ini untuk bulan tersebut sudah tercatat.",
        );
      }
    }

    return await ctx.db.insert("kas", {
      date,
      kind: args.kind,
      category,
      description,
      amount,
      status: "terverifikasi",
      ...(args.method ? { method: args.method } : {}),
      ...(isIuran ? { period } : {}),
      ...(note ? { note } : {}),
      ...(proof ? { proof } : {}),
      ...(args.kind === "masuk" && args.householdId
        ? { householdId: args.householdId, householdLabel }
        : {}),
      createdById: userId,
      createdByName: profile.name,
      createdAt: Date.now(),
      verifiedByName: profile.name,
      verifiedAt: Date.now(),
    });
  },
});

/** Warga membayar iuran dari portal; menunggu verifikasi pengurus. */
export const pay = mutation({
  args: {
    period: v.string(),
    method: v.union(v.literal("tunai"), v.literal("transfer")),
    note: v.optional(v.string()),
    clientKey: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId, profile } = await requireProfile(ctx);
    if (!(await claimWriteKey(ctx, userId, "kas.pay", args.clientKey))) return;
    // Pengurus yang juga tinggal di cluster membayar dari mode warga, memakai
    // rumah yang tertaut ke akunnya. Akun tanpa rumah tetap ditolak di bawah.
    if (!profile.householdId) throw new Error("Akun Anda belum terhubung ke rumah.");
    if (!/^\d{4}-\d{2}$/.test(args.period)) throw new Error("Periode iuran tidak valid.");

    const household = await ctx.db.get(profile.householdId);
    if (!household) throw new Error("Rumah tidak ditemukan.");

    const existing = await ctx.db
      .query("kas")
      .withIndex("by_household", (q) => q.eq("householdId", household._id))
      .take(500);
    const duplicate = existing.find(
      (row) =>
        row.period === args.period &&
        row.category === "Iuran Warga" &&
        row.status !== "ditolak",
    );
    if (duplicate) {
      throw new Error(
        duplicate.status === "menunggu"
          ? "Pembayaran bulan ini sedang menunggu verifikasi pengurus."
          : "Iuran bulan ini sudah tercatat lunas.",
      );
    }

    const settings = await readSettings(ctx);
    const note = optionalText(args.note, 300);
    const today = new Date();
    const date = `${today.getFullYear()}-${`${today.getMonth() + 1}`.padStart(2, "0")}-${`${today.getDate()}`.padStart(2, "0")}`;

    return await ctx.db.insert("kas", {
      date,
      kind: "masuk",
      category: "Iuran Warga",
      description: `Iuran ${monthLabel(args.period)} ${household.address}`,
      amount: settings.kasNominal,
      status: "menunggu",
      method: args.method,
      period: args.period,
      ...(note ? { note } : { note: "Dibayar melalui portal" }),
      householdId: household._id,
      householdLabel: household.address,
      createdById: userId,
      createdByName: profile.name,
      createdAt: Date.now(),
    });
  },
});

export const setStatus = mutation({
  args: {
    id: v.id("kas"),
    status: v.union(v.literal("terverifikasi"), v.literal("ditolak")),
  },
  handler: async (ctx, { id, status }) => {
    const { profile } = await requireAdmin(ctx);
    const existing = await ctx.db.get(id);
    if (!existing) throw new Error("Transaksi tidak ditemukan.");
    if (existing.status !== "menunggu") {
      throw new Error("Hanya pembayaran yang menunggu dapat diverifikasi.");
    }
    // Catatan bawaan portal tidak boleh tetap berbunyi "menunggu verifikasi"
    // setelah pengurus memutuskan. Catatan tulisan warga dibiarkan apa adanya.
    const systemNote = /^dibayar melalui portal(?:\s*,\s*menunggu verifikasi)?\.?$/i;
    const note =
      existing.note && systemNote.test(existing.note.trim())
        ? status === "terverifikasi"
          ? "Dibayar melalui portal, terverifikasi"
          : "Dibayar melalui portal, ditolak"
        : existing.note;
    await ctx.db.patch(id, {
      status,
      ...(note ? { note } : {}),
      ...(status === "terverifikasi" ? { verifiedByName: profile.name } : {}),
      verifiedAt: Date.now(),
    });
  },
});

export const remove = mutation({
  args: { id: v.id("kas") },
  handler: async (ctx, { id }) => {
    await requireAdmin(ctx);
    const existing = await ctx.db.get(id);
    if (!existing) throw new Error("Transaksi tidak ditemukan.");
    await ctx.db.delete(id);
  },
});
