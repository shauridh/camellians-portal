import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

const role = v.union(v.literal("admin"), v.literal("warga"));
const gender = v.union(v.literal("L"), v.literal("P"));
const kasKind = v.union(v.literal("masuk"), v.literal("keluar"));
const kasStatus = v.union(
  v.literal("menunggu"),
  v.literal("terverifikasi"),
  v.literal("ditolak"),
);
const kasMethod = v.union(v.literal("tunai"), v.literal("transfer"));
const depositStatus = v.union(
  v.literal("menunggu"),
  v.literal("terverifikasi"),
  v.literal("ditolak"),
);
const householdStatus = v.union(
  v.literal("belum_dihuni"),
  v.literal("menunggu"),
  v.literal("terverifikasi"),
);
const infoCategory = v.union(
  v.literal("Pengumuman"),
  v.literal("Kesehatan"),
  v.literal("Keamanan"),
  v.literal("Pembangunan"),
  v.literal("Lingkungan"),
);

export default defineSchema({
  /**
   * Kunci tetap untuk seluruh data domain. Dulu tabel ini dibuat oleh
   * `@convex-dev/auth`; sekarang didefinisikan sendiri agar tidak bergantung pada
   * pustaka auth lama. Hanya `email` yang dipakai, sisanya dipertahankan opsional
   * supaya dokumen lama tetap valid.
   */
  users: defineTable({
    email: v.optional(v.string()),
    name: v.optional(v.string()),
    image: v.optional(v.string()),
    phone: v.optional(v.string()),
    emailVerificationTime: v.optional(v.number()),
    phoneVerificationTime: v.optional(v.number()),
    isAnonymous: v.optional(v.boolean()),
  }).index("email", ["email"]),

  /**
   * Pemetaan identitas Clerk (`subject`) ke baris `users`. `users` tetap menjadi
   * kunci asing untuk profil, klaim rumah, suara poling, RSVP, dan antrean tulis,
   * sehingga migrasi auth tidak perlu menyentuh semua modul itu.
   */
  clerkUsers: defineTable({
    subject: v.string(),
    userId: v.id("users"),
  }).index("by_subject", ["subject"]),

  profiles: defineTable({
    userId: v.id("users"),
    name: v.string(),
    email: v.string(),
    /** Nama tampilan yang bisa diubah warga sendiri; tidak dipakai untuk login. */
    username: v.optional(v.string()),
    phone: v.optional(v.string()),
    role,
    unit: v.string(),
    householdId: v.optional(v.id("households")),
  })
    .index("by_user", ["userId"])
    .index("by_role", ["role"])
    .index("by_household", ["householdId"]),

  households: defineTable({
    block: v.string(),
    number: v.string(),
    address: v.string(),
    status: householdStatus,
    // Satu rumah boleh diajukan beberapa akun; pengurus menyetujui tiap akun.
    claims: v.optional(
      v.array(
        v.object({
          id: v.string(),
          userId: v.id("users"),
          name: v.string(),
          createdAt: v.number(),
        }),
      ),
    ),
    claimedByUserId: v.optional(v.id("users")),
    claimedByName: v.optional(v.string()),
    claimedAt: v.optional(v.number()),
    members: v.array(
      v.object({
        id: v.string(),
        name: v.string(),
        birthDate: v.string(),
        gender,
        relation: v.string(),
        // Data lama: kendaraan dulu menempel pada anggota.
        vehicleType: v.optional(v.string()),
        plateNumber: v.optional(v.string()),
      }),
    ),
    // Kendaraan berlaku untuk rumah, bukan per anggota keluarga.
    vehicles: v.optional(
      v.array(
        v.object({
          id: v.string(),
          type: v.string(),
          plateNumber: v.optional(v.string()),
        }),
      ),
    ),
    createdAt: v.number(),
  })
    .index("by_block", ["block"])
    .index("by_address", ["address"])
    .index("by_status", ["status"]),

  kas: defineTable({
    date: v.string(),
    kind: kasKind,
    category: v.string(),
    description: v.string(),
    amount: v.number(),
    status: kasStatus,
    method: v.optional(kasMethod),
    period: v.optional(v.string()),
    note: v.optional(v.string()),
    proof: v.optional(v.string()),
    householdId: v.optional(v.id("households")),
    householdLabel: v.optional(v.string()),
    createdById: v.id("users"),
    createdByName: v.string(),
    createdAt: v.number(),
    verifiedByName: v.optional(v.string()),
    verifiedAt: v.optional(v.number()),
  })
    .index("by_date", ["date"])
    .index("by_status", ["status"])
    .index("by_household", ["householdId"]),

  deposits: defineTable({
    householdId: v.id("households"),
    householdLabel: v.string(),
    recordedById: v.id("users"),
    recordedByName: v.string(),
    date: v.string(),
    minyakMl: v.number(),
    botolGr: v.number(),
    status: depositStatus,
    note: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_date", ["date"])
    .index("by_status", ["status"])
    .index("by_household", ["householdId"]),

  settings: defineTable({
    key: v.string(),
    kasNominal: v.number(),
    minyakPerLiter: v.number(),
    botolPerKg: v.number(),
    blocks: v.optional(v.array(v.string())),
    iconDataUrl: v.optional(v.string()),
    updatedAt: v.number(),
  }).index("by_key", ["key"]),

  posts: defineTable({
    title: v.string(),
    category: infoCategory,
    excerpt: v.string(),
    body: v.string(),
    publishedAt: v.string(),
    pinned: v.boolean(),
    author: v.string(),
  }).index("by_publishedAt", ["publishedAt"]),

  agenda: defineTable({
    title: v.string(),
    date: v.string(),
    startTime: v.string(),
    endTime: v.string(),
    location: v.string(),
    description: v.string(),
    category: v.string(),
  }).index("by_date", ["date"]),

  rsvps: defineTable({
    agendaId: v.id("agenda"),
    userId: v.id("users"),
    name: v.string(),
    attending: v.boolean(),
    guestCount: v.number(),
  })
    .index("by_agenda", ["agendaId"])
    .index("by_agenda_user", ["agendaId", "userId"]),

  gallery: defineTable({
    title: v.string(),
    date: v.string(),
    category: v.string(),
    description: v.string(),
    imageUrl: v.optional(v.string()),
    cover: v.string(),
  }).index("by_date", ["date"]),

  polls: defineTable({
    question: v.string(),
    description: v.string(),
    options: v.array(v.object({ id: v.string(), label: v.string() })),
    status: v.union(v.literal("aktif"), v.literal("selesai")),
    closesAt: v.optional(v.string()),
    createdAt: v.number(),
    createdByName: v.string(),
  }).index("by_createdAt", ["createdAt"]),

  /**
   * Kunci idempotensi dari antrean tulis offline. Satu baris per mutasi yang
   * berhasil; kiriman ulang dengan kunci sama tidak membuat data kedua.
   */
  clientWrites: defineTable({
    userId: v.id("users"),
    key: v.string(),
    action: v.string(),
    at: v.number(),
  })
    .index("by_user_key", ["userId", "key"])
    .index("by_at", ["at"]),

  pollVotes: defineTable({
    pollId: v.id("polls"),
    userId: v.id("users"),
    optionId: v.string(),
    votedAt: v.number(),
  })
    .index("by_poll", ["pollId"])
    .index("by_poll_user", ["pollId", "userId"])
    .index("by_user", ["userId"]),
});
