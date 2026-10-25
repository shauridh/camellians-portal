import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin, requireProfile } from "./lib/access";
import { claimWriteKey } from "./lib/idempotency";
import { optionalText, requireISODate, requireText } from "./lib/validate";

const memberInput = v.object({
  id: v.optional(v.string()),
  name: v.string(),
  birthDate: v.string(),
  gender: v.union(v.literal("L"), v.literal("P")),
  relation: v.string(),
  vehicleType: v.optional(v.string()),
  plateNumber: v.optional(v.string()),
});

function ageOn(birthDate: string, now = new Date()): number {
  const [year, month, day] = birthDate.split("-").map(Number);
  let age = now.getFullYear() - year;
  const monthDiff = now.getMonth() - (month - 1);
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < day)) age -= 1;
  return age;
}

function addressOf(block: string, number: string): string {
  return `Blok ${block} No. ${number}`;
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireProfile(ctx);
    const rows = await ctx.db.query("households").take(1000);
    return rows
      .sort((a, b) => a.address.localeCompare(b.address, "id", { numeric: true }))
      .map((row) => ({ ...row, id: row._id }));
  },
});

/**
 * Pilihan rumah pada formulir pendaftaran. Semua rumah dibuka agar anggota
 * keluarga dapat memakai akun sendiri pada rumah yang sudah dihuni. Hanya
 * alamat dan status yang dikirim; data penghuni tetap terlindungi. Dipakai
 * sebelum akun punya sesi.
 */
export const openForSignup = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query("households").take(1000);
    return rows
      .sort((a, b) => a.address.localeCompare(b.address, "id", { numeric: true }))
      .map((row) => ({ id: row._id, address: row.address, status: row.status }));
  },
});

/**
 * Pengajuan rumah milik akun ini yang masih menunggu keputusan pengurus.
 * Dipakai layar pilih rumah agar warga tidak mengajukan dua kali.
 */
export const myClaim = query({
  args: {},
  handler: async (ctx) => {
    const { userId } = await requireProfile(ctx);
    const rows = await ctx.db.query("households").take(1000);
    const found = rows.find((row) =>
      (row.claims ?? []).some((claim) => claim.userId === userId),
    );
    if (!found) return null;
    return { id: found._id, address: found.address };
  },
});

export const save = mutation({
  args: {
    id: v.optional(v.id("households")),
    block: v.string(),
    number: v.string(),
    clientKey: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { userId } = await requireAdmin(ctx);
    // Runs before the duplicate-address check so a replayed create stops here
    // instead of being told its own row already exists.
    if (!(await claimWriteKey(ctx, userId, "households.save", args.clientKey))) return;
    const block = requireText(args.block, "Blok", 8).toUpperCase();
    const number = requireText(args.number, "Nomor rumah", 12);
    const address = addressOf(block, number);

    const existing = await ctx.db.query("households").take(1000);
    const duplicate = existing.find(
      (household) =>
        household._id !== args.id &&
        household.address.trim().toLowerCase() === address.toLowerCase(),
    );
    if (duplicate) throw new Error("Rumah dengan blok dan nomor itu sudah terdaftar.");

    if (args.id) {
      const current = await ctx.db.get(args.id);
      if (!current) throw new Error("Rumah tidak ditemukan.");
      await ctx.db.patch(args.id, { block, number, address });
      const linked = await ctx.db
        .query("profiles")
        .withIndex("by_household", (q) => q.eq("householdId", args.id))
        .take(50);
      for (const profile of linked) {
        await ctx.db.patch(profile._id, { unit: address });
      }
      return args.id;
    }

    return await ctx.db.insert("households", {
      block,
      number,
      address,
      status: "belum_dihuni",
      members: [],
      createdAt: Date.now(),
    });
  },
});

export const remove = mutation({
  args: { id: v.id("households") },
  handler: async (ctx, { id }) => {
    await requireAdmin(ctx);
    const household = await ctx.db.get(id);
    if (!household) throw new Error("Rumah tidak ditemukan.");

    const linked = await ctx.db
      .query("profiles")
      .withIndex("by_household", (q) => q.eq("householdId", id))
      .take(50);
    if (linked.length > 0) {
      throw new Error(
        linked.length === 1
          ? `Rumah masih terhubung ke akun ${linked[0].name}.`
          : `Rumah masih terhubung ke ${linked.length} akun warga.`,
      );
    }

    const deposit = await ctx.db
      .query("deposits")
      .withIndex("by_household", (q) => q.eq("householdId", id))
      .first();
    if (deposit) {
      throw new Error("Rumah memiliki riwayat setoran limbah dan tidak dapat dihapus.");
    }

    await ctx.db.delete(id);
  },
});

/**
 * Warga memilih rumah; pengurus menyetujui tiap akun. Rumah yang sudah dihuni
 * tetap dapat diajukan anggota keluarga lain, mis. pasangan atau anak dewasa.
 */
export const claim = mutation({
  args: { householdId: v.id("households") },
  handler: async (ctx, { householdId }) => {
    const { userId, profile } = await requireProfile(ctx);
    if (profile.role === "admin") {
      throw new Error("Akun pengurus tidak memilih rumah warga.");
    }
    if (profile.householdId) throw new Error("Akun Anda sudah terhubung ke rumah.");
    const household = await ctx.db.get(householdId);
    if (!household) throw new Error("Rumah tidak ditemukan.");

    // Satu akun hanya boleh punya satu pengajuan aktif. Beberapa akun boleh
    // mengajukan rumah yang sama.
    const all = await ctx.db.query("households").take(1000);
    const alreadyPending = all.some(
      (row) =>
        (row.claims ?? []).some((claim) => claim.userId === userId) ||
        (row.status === "menunggu" &&
          !row.claims?.length &&
          row.claimedByUserId === userId),
    );
    if (alreadyPending) {
      throw new Error("Akun Anda sudah mengajukan rumah. Tunggu keputusan pengurus.");
    }

    const stored = household.claims ?? [];
    // Data lama menyimpan satu pengaju di field claimedBy*; sertakan sebagai
    // pengajuan agar tidak hilang saat pengajuan kedua masuk.
    const legacy =
      household.status === "menunggu" && household.claimedByUserId && stored.length === 0
        ? [
            {
              id: `legacy-${household._id}`,
              userId: household.claimedByUserId,
              name: household.claimedByName ?? "Warga",
              createdAt: household.claimedAt ?? household.createdAt,
            },
          ]
        : [];
    const createdAt = Date.now();
    const claim = {
      id: `claim-${createdAt.toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      userId,
      name: profile.name,
      createdAt,
    };

    await ctx.db.patch(householdId, {
      claims: [...legacy, ...stored, claim],
      ...(household.status === "belum_dihuni"
        ? {
            status: "menunggu" as const,
            claimedByUserId: userId,
            claimedByName: profile.name,
            claimedAt: createdAt,
          }
        : {}),
    });
  },
});

export const review = mutation({
  args: {
    id: v.id("households"),
    userId: v.id("users"),
    approve: v.boolean(),
  },
  handler: async (ctx, { id, userId, approve }) => {
    await requireAdmin(ctx);
    const household = await ctx.db.get(id);
    if (!household) throw new Error("Rumah tidak ditemukan.");

    const claims = household.claims ?? [];
    const claim = claims.find((item) => item.userId === userId);
    const legacyClaim =
      !claim &&
      household.status === "menunggu" &&
      !claims.length &&
      household.claimedByUserId === userId;
    if (!claim && !legacyClaim) {
      throw new Error("Pengajuan akun ini tidak ditemukan atau sudah diproses.");
    }

    if (approve) {
      const claimant = await ctx.db
        .query("profiles")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .unique();
      if (!claimant) throw new Error("Profil akun pengaju belum siap. Minta warga masuk sekali lagi.");
      if (claimant.householdId && claimant.householdId !== id) {
        throw new Error("Akun ini sudah terhubung ke rumah lain.");
      }

      await ctx.db.patch(id, {
        claims: claims.filter((item) => item.userId !== userId),
        status: "terverifikasi",
        ...(household.claimedByUserId
          ? {}
          : {
              claimedByUserId: userId,
              claimedByName: claimant.name,
              claimedAt: Date.now(),
            }),
      });
      if (claimant.householdId !== id) {
        await ctx.db.patch(claimant._id, {
          householdId: id,
          unit: household.address,
        });
      }
      return;
    }

    const remaining = claims.filter((item) => item.userId !== userId);
    const reset = household.status === "menunggu" && remaining.length === 0;
    await ctx.db.patch(id, {
      claims: remaining,
      ...(reset
        ? {
            status: "belum_dihuni" as const,
            claimedByUserId: undefined,
            claimedByName: undefined,
            claimedAt: undefined,
          }
        : {}),
    });
  },
});

const vehicleInput = v.object({
  id: v.optional(v.string()),
  type: v.string(),
  plateNumber: v.optional(v.string()),
});

/** Warga mengelola anggota keluarganya sendiri. Kendaraan punya mutasi sendiri. */
export const saveFamily = mutation({
  args: { members: v.array(memberInput) },
  handler: async (ctx, args) => {
    const { profile } = await requireProfile(ctx);
    if (!profile.householdId) {
      throw new Error("Akun Anda belum terhubung ke rumah.");
    }
    const household = await ctx.db.get(profile.householdId);
    if (!household) throw new Error("Rumah tidak ditemukan.");
    if (args.members.length === 0) {
      throw new Error("Minimal satu anggota keluarga harus didata.");
    }

    const now = new Date();
    const members = args.members.map((member, index) => {
      const name = requireText(member.name, "Nama anggota", 120);
      const birthDate = requireISODate(member.birthDate, `Tanggal lahir ${name}`);
      const age = ageOn(birthDate, now);
      if (age < 0) throw new Error(`Tanggal lahir ${name} tidak boleh di masa depan.`);
      if (age > 120) throw new Error(`Tanggal lahir ${name} tidak masuk akal.`);
      return {
        id: member.id?.trim() || `anggota-${Date.now().toString(36)}-${index}`,
        name,
        birthDate,
        gender: member.gender,
        relation: requireText(member.relation, `Hubungan ${name}`, 60),
      };
    });

    // Data lama yang menempel pada anggota dipindahkan ke kendaraan rumah.
    const migrated =
      household.vehicles === undefined
        ? household.members
            .filter((member) => member.vehicleType || member.plateNumber)
            .map((member, index) => ({
              id: `kendaraan-${Date.now().toString(36)}-${index}`,
              type: member.vehicleType ?? "Kendaraan",
              ...(member.plateNumber ? { plateNumber: member.plateNumber } : {}),
            }))
        : null;

    await ctx.db.patch(household._id, {
      members,
      ...(migrated ? { vehicles: migrated } : {}),
    });
  },
});

/** Kendaraan dicatat per rumah; warga mengubah daftar rumahnya sendiri. */
export const saveVehicles = mutation({
  args: { vehicles: v.array(vehicleInput) },
  handler: async (ctx, args) => {
    const { profile } = await requireProfile(ctx);
    if (!profile.householdId) {
      throw new Error("Akun Anda belum terhubung ke rumah.");
    }
    const household = await ctx.db.get(profile.householdId);
    if (!household) throw new Error("Rumah tidak ditemukan.");

    const plates = new Set<string>();
    const vehicles = args.vehicles.map((vehicle, index) => {
      const type = requireText(vehicle.type, "Jenis kendaraan", 40);
      const plateNumber = optionalText(vehicle.plateNumber?.toUpperCase(), 16);
      if (plateNumber) {
        if (plates.has(plateNumber)) {
          throw new Error(`Nomor plat ${plateNumber} tercatat lebih dari sekali.`);
        }
        plates.add(plateNumber);
      }
      return {
        id: vehicle.id?.trim() || `kendaraan-${Date.now().toString(36)}-${index}`,
        type,
        ...(plateNumber ? { plateNumber } : {}),
      };
    });

    await ctx.db.patch(household._id, { vehicles });
  },
});
