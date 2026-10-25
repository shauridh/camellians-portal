import { v } from "convex/values";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { requireAdmin, requireProfile } from "./lib/access";
import { requireAmount } from "./lib/validate";

export const SETTINGS_DEFAULTS = {
  kasNominal: 80_000,
  minyakPerLiter: 6_000,
  botolPerKg: 2_500,
  blocks: "ABCDEFGHIJK".split(""),
};

export async function readSettings(ctx: QueryCtx) {
  const row = await ctx.db
    .query("settings")
    .withIndex("by_key", (q) => q.eq("key", "app"))
    .unique();
  return {
    kasNominal: row?.kasNominal ?? SETTINGS_DEFAULTS.kasNominal,
    minyakPerLiter: row?.minyakPerLiter ?? SETTINGS_DEFAULTS.minyakPerLiter,
    botolPerKg: row?.botolPerKg ?? SETTINGS_DEFAULTS.botolPerKg,
    blocks: row?.blocks?.length ? row.blocks : SETTINGS_DEFAULTS.blocks,
    ...(row?.iconDataUrl ? { iconDataUrl: row.iconDataUrl } : {}),
  };
}

export const get = query({
  args: {},
  handler: async (ctx) => {
    await requireProfile(ctx);
    return await readSettings(ctx);
  },
});

export const save = mutation({
  args: {
    kasNominal: v.number(),
    minyakPerLiter: v.number(),
    botolPerKg: v.number(),
    blocks: v.array(v.string()),
    iconDataUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const kasNominal = requireAmount(args.kasNominal, "Nominal iuran");
    const minyakPerLiter = requireAmount(args.minyakPerLiter, "Harga minyak");
    const botolPerKg = requireAmount(args.botolPerKg, "Harga botol");
    const blocks = [
      ...new Set<string>(
        args.blocks
          .map((block) => block.trim().toUpperCase())
          .filter((block) => /^[A-Z]{1,2}$/.test(block)),
      ),
    ].sort((a, b) => a.localeCompare(b, "id"));
    if (blocks.length === 0) throw new Error("Minimal satu blok rumah harus aktif.");
    if (args.iconDataUrl && args.iconDataUrl.length > 400_000) {
      throw new Error("Ukuran ikon terlalu besar. Gunakan gambar di bawah 300 KB.");
    }
    if (args.iconDataUrl && !/^data:image\/(png|jpeg|webp);base64,/.test(args.iconDataUrl)) {
      throw new Error("Format ikon harus PNG, JPG, atau WebP.");
    }
    // String kosong berarti pengurus menghapus ikon kustom.
    const iconDataUrl = args.iconDataUrl?.trim() ? args.iconDataUrl : undefined;

    const row = await ctx.db
      .query("settings")
      .withIndex("by_key", (q) => q.eq("key", "app"))
      .unique();
    const payload = {
      kasNominal,
      minyakPerLiter,
      botolPerKg,
      blocks,
      iconDataUrl,
      updatedAt: Date.now(),
    };
    if (row) {
      await ctx.db.patch(row._id, payload);
      return;
    }
    await ctx.db.insert("settings", { key: "app", ...payload });
  },
});
