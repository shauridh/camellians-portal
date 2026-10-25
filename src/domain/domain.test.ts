import { describe, expect, it } from "vitest";
import type { Household, KasTransaction, Poll, WasteDeposit } from "../types";
import { assertOwnerOrAdmin, canManage, effectiveRole } from "./access";
import { cleanErrorMessage } from "./errors";
import {
  categoryBreakdown,
  filterKas,
  firstUnpaidPeriod,
  formatPeriodsInText,
  householdMutations,
  monthlyFlow,
  paymentNoteForStatus,
  summarizeKas,
} from "./kas";
import { canVote, tallyPoll, isPollOpen } from "./polls";
import {
  convertMeasureValue,
  depositValue,
  formatMass,
  formatVolume,
  parseMassGr,
  parseVolumeMl,
  rankOf,
  summarizeDeposits,
  wasteLeaderboard,
} from "./waste";
import {
  ageGroupOf,
  ageOn,
  claimableHouseholds,
  headNameOf,
  householdClaimRequests,
  householdsStats,
  myPendingClaim,
  householdVehicles,
  searchHouseholds,
  upcomingBirthdays,
  DEFAULT_BLOCKS,
  normalizeBlocks,
} from "./households";

const PRICES = { minyakPerLiter: 6_000, botolPerKg: 2_500 };

function tx(partial: Partial<KasTransaction> & { id: string }): KasTransaction {
  return {
    date: "2026-10-05",
    kind: "masuk",
    category: "Iuran Warga",
    description: "Iuran bulanan",
    amount: 80_000,
    status: "terverifikasi",
    createdByName: "Ratna",
    createdAt: 0,
    ...partial,
  };
}

function deposit(
  partial: Partial<WasteDeposit> & { id: string; householdId: string },
): WasteDeposit {
  return {
    householdLabel: "Blok A No. 05",
    recordedById: "u1",
    recordedByName: "Warga",
    date: "2026-10-10",
    minyakMl: 0,
    botolGr: 0,
    status: "terverifikasi",
    createdAt: 0,
    ...partial,
  };
}

describe("ringkasan kas", () => {
  it("hanya menghitung transaksi terverifikasi dan memisahkan yang menunggu", () => {
    const summary = summarizeKas([
      tx({ id: "1", amount: 3_200_000 }),
      tx({ id: "2", kind: "keluar", amount: 685_000 }),
      tx({ id: "3", amount: 80_000, status: "menunggu", householdId: "h-1" }),
      tx({ id: "4", amount: 80_000, status: "ditolak" }),
    ]);
    expect(summary).toEqual({
      masuk: 3_200_000,
      keluar: 685_000,
      saldo: 2_515_000,
      count: 2,
      pendingCount: 1,
      pendingAmount: 80_000,
    });
  });

  it("menyaring transaksi berdasarkan bulan, jenis, status, dan kata kunci", () => {
    const rows = [
      tx({ id: "1", description: "Iuran Oktober", date: "2026-10-02" }),
      tx({
        id: "2",
        kind: "keluar",
        category: "Operasional",
        description: "Lampu gang",
        date: "2026-09-20",
      }),
      tx({ id: "3", description: "Iuran menunggu", status: "menunggu" }),
    ];
    expect(filterKas(rows, { month: "2026-10" }).map((row) => row.id)).toEqual(["1", "3"]);
    expect(filterKas(rows, { kind: "keluar" }).map((row) => row.id)).toEqual(["2"]);
    expect(filterKas(rows, { query: "lampu" }).map((row) => row.id)).toEqual(["2"]);
    expect(filterKas(rows, { status: "menunggu" }).map((row) => row.id)).toEqual(["3"]);
  });

  it("menampilkan mutasi hanya untuk rumah yang diminta", () => {
    const rows = [
      tx({ id: "1", householdId: "h-1" }),
      tx({ id: "2", householdId: "h-2" }),
      tx({ id: "3", householdId: "h-1", kind: "keluar" }),
      tx({ id: "4", householdId: "h-1", status: "menunggu" }),
    ];
    expect(householdMutations(rows, "h-1").map((row) => row.id)).toEqual(["1", "4"]);
    expect(householdMutations(rows, undefined)).toEqual([]);
  });

  it("membangun arus kas enam bulan berurutan dari transaksi terverifikasi", () => {
    const flow = monthlyFlow(
      [
        tx({ id: "1", date: "2026-10-02", amount: 500_000 }),
        tx({ id: "2", date: "2026-10-08", kind: "keluar", amount: 200_000 }),
        tx({ id: "3", date: "2026-10-09", amount: 80_000, status: "menunggu" }),
        tx({ id: "4", date: "2026-05-08", amount: 100_000 }),
      ],
      6,
      new Date(2026, 9, 22),
    );
    expect(flow.map((bucket) => bucket.key)).toEqual([
      "2026-05",
      "2026-06",
      "2026-07",
      "2026-08",
      "2026-09",
      "2026-10",
    ]);
    expect(flow[5]).toMatchObject({ masuk: 500_000, keluar: 200_000, net: 300_000 });
    expect(flow[0].masuk).toBe(100_000);
  });

  it("membagi total pengeluaran per kategori", () => {
    const rows = [
      tx({ id: "1", kind: "keluar", category: "Operasional", amount: 300_000 }),
      tx({ id: "2", kind: "keluar", category: "Operasional", amount: 100_000 }),
      tx({ id: "3", kind: "keluar", category: "Kegiatan", amount: 100_000 }),
      tx({ id: "4", amount: 900_000 }),
    ];
    const breakdown = categoryBreakdown(rows, "keluar");
    expect(breakdown).toHaveLength(2);
    expect(breakdown[0]).toMatchObject({ category: "Operasional", total: 400_000 });
    expect(breakdown[0].share).toBeCloseTo(0.8);
  });
});

describe("periode & status pembayaran", () => {
  it("mengganti periode mentah di teks menjadi nama bulan", () => {
    expect(formatPeriodsInText("Iuran 2026-10 Blok A No. 12")).toBe(
      "Iuran Oktober 2026 Blok A No. 12",
    );
    expect(formatPeriodsInText("Iuran 2026-13 Blok A No. 12")).toBe(
      "Iuran 2026-13 Blok A No. 12",
    );
    expect(formatPeriodsInText("Penjualan limbah")).toBe("Penjualan limbah");
  });

  it("memilih bulan belum dibayar paling awal", () => {
    const periods = ["2026-10", "2026-09", "2026-08", "2026-07"];
    const payments = [
      tx({ id: "1", period: "2026-10", status: "terverifikasi" }),
      tx({ id: "2", period: "2026-09", status: "menunggu" }),
      tx({ id: "3", period: "2026-08", status: "ditolak" }),
    ];
    expect(firstUnpaidPeriod(periods, payments)).toBe("2026-08");
    expect(
      firstUnpaidPeriod(
        ["2026-10", "2026-09"],
        [
          tx({ id: "1", period: "2026-10", status: "terverifikasi" }),
          tx({ id: "2", period: "2026-09", status: "menunggu" }),
        ],
      ),
    ).toBeNull();
  });

  it("memperbarui catatan sistem saat status pembayaran berubah", () => {
    expect(
      paymentNoteForStatus("Dibayar melalui portal, menunggu verifikasi", "terverifikasi"),
    ).toBe("Dibayar melalui portal, terverifikasi");
    expect(paymentNoteForStatus("Dibayar melalui portal", "ditolak")).toBe(
      "Dibayar melalui portal, ditolak",
    );
    expect(paymentNoteForStatus(undefined, "terverifikasi")).toBeUndefined();
  });

  it("mempertahankan catatan tulisan warga", () => {
    expect(paymentNoteForStatus("Transfer BCA 23 Okt", "terverifikasi")).toBe(
      "Transfer BCA 23 Okt",
    );
  });
});

describe("limbah minyak & botol", () => {
  it("menjumlahkan volume dan berat terverifikasi serta nilainya", () => {
    const summary = summarizeDeposits(
      [
        deposit({ id: "1", householdId: "a", minyakMl: 2_500, botolGr: 3_400 }),
        deposit({ id: "2", householdId: "a", minyakMl: 1_500 }),
        deposit({ id: "3", householdId: "a", minyakMl: 2_000, status: "menunggu" }),
        deposit({ id: "4", householdId: "a", botolGr: 5_000, status: "ditolak" }),
      ],
      PRICES,
    );
    expect(summary.minyakMl).toBe(4_000);
    expect(summary.botolGr).toBe(3_400);
    expect(summary.value).toBe(4 * 6_000 + 3.4 * 2_500);
    expect(summary.pendingMinyakMl).toBe(2_000);
    expect(summary.verifiedCount).toBe(2);
    expect(summary.pendingCount).toBe(1);
    expect(summary.rejectedCount).toBe(1);
  });

  it("menghitung nilai setoran dari harga per liter dan per kg", () => {
    expect(depositValue(deposit({ id: "1", householdId: "a", minyakMl: 1_000 }), PRICES)).toBe(
      6_000,
    );
    expect(depositValue(deposit({ id: "2", householdId: "a", botolGr: 2_000 }), PRICES)).toBe(
      5_000,
    );
  });

  it("memformat satuan ml/L dan gr/kg", () => {
    expect(formatVolume(750)).toBe("750 ml");
    expect(formatVolume(2_500)).toBe("2,5 L");
    expect(formatMass(900)).toBe("900 gr");
    expect(formatMass(3_400)).toBe("3,4 kg");
  });

  it("mengubah input desimal liter dan kilogram menjadi satuan dasar", () => {
    expect(parseVolumeMl("0.75", "L")).toBe(750);
    expect(parseVolumeMl("0,75", "L")).toBe(750);
    expect(parseVolumeMl("750", "ml")).toBe(750);
    expect(parseMassGr("1.2", "kg")).toBe(1_200);
    expect(parseMassGr("1,2", "kg")).toBe(1_200);
    expect(parseMassGr("1200", "gr")).toBe(1_200);
    expect(parseVolumeMl("", "L")).toBe(0);
    expect(parseVolumeMl("-1", "L")).toBeNull();
    expect(parseMassGr("bukan angka", "kg")).toBeNull();
  });

  it("mengonversi nilai saat satuan diganti tanpa mengubah arti", () => {
    expect(convertMeasureValue("750", "ml", "L")).toBe("0.75");
    expect(convertMeasureValue("0.75", "L", "ml")).toBe("750");
    expect(convertMeasureValue("1200", "gr", "kg")).toBe("1.2");
    expect(convertMeasureValue("1.2", "kg", "gr")).toBe("1200");
    expect(convertMeasureValue("", "ml", "L")).toBe("");
  });

  it("memeringkatkan rumah berdasarkan nilai setoran terverifikasi", () => {
    const homes: Pick<Household, "id" | "address">[] = [
      { id: "a", address: "Blok A No. 05" },
      { id: "b", address: "Blok B No. 07" },
      { id: "c", address: "Blok C No. 11" },
    ];
    const deposits = [
      deposit({ id: "1", householdId: "a", botolGr: 4_000 }),
      deposit({ id: "2", householdId: "b", minyakMl: 3_000 }),
      deposit({ id: "3", householdId: "b", minyakMl: 5_000, status: "menunggu" }),
      deposit({ id: "4", householdId: "a", minyakMl: 1_000 }),
    ];
    const leaderboard = wasteLeaderboard(deposits, homes, PRICES);
    expect(leaderboard.map((entry) => entry.address)).toEqual([
      "Blok B No. 07",
      "Blok A No. 05",
      "Blok C No. 11",
    ]);
    expect(leaderboard[0]).toMatchObject({
      minyakLiter: 3,
      botolKg: 0,
      totalValue: 18_000,
      entries: 1,
    });
    expect(leaderboard[1].totalValue).toBe(16_000);
    expect(rankOf(leaderboard, "a")).toBe(2);
    expect(rankOf(leaderboard, "tidak-ada")).toBeNull();
  });

  it("memakai alamat sebagai pemecah seri yang stabil", () => {
    const homes = [
      { id: "c", address: "Blok C No. 11" },
      { id: "a", address: "Blok A No. 05" },
    ];
    const deposits = [
      deposit({ id: "1", householdId: "c", minyakMl: 1_000 }),
      deposit({ id: "2", householdId: "a", minyakMl: 1_000 }),
    ];
    expect(wasteLeaderboard(deposits, homes, PRICES).map((entry) => entry.address)).toEqual([
      "Blok A No. 05",
      "Blok C No. 11",
    ]);
  });
});

describe("direktori rumah & kependudukan", () => {
  const members = (birthDates: string[]): Household["members"] =>
    birthDates.map((birthDate, index) => ({
      id: `m-${index}`,
      name: `Warga ${index}`,
      birthDate,
      gender: index % 2 === 0 ? "L" : "P",
      relation: index === 0 ? "Kepala Keluarga" : "Anak",
    }));

  const homes: Household[] = [
    {
      id: "a",
      block: "A",
      number: "05",
      address: "Blok A No. 05",
      status: "terverifikasi",
      createdAt: 0,
      members: [
        ...members(["1985-10-22", "2015-03-04"]),
        {
          id: "m-car",
          name: "Rina",
          birthDate: "1989-04-17",
          gender: "P",
          relation: "Istri",
          vehicleType: "Mobil",
          plateNumber: "B 1234 XYZ",
        },
      ],
    },
    {
      id: "b",
      block: "B",
      number: "07",
      address: "Blok B No. 07",
      status: "terverifikasi",
      createdAt: 0,
      members: members(["1950-10-24"]),
    },
    {
      id: "c",
      block: "C",
      number: "11",
      address: "Blok C No. 11",
      status: "menunggu",
      claimedByUserId: "u-9",
      claimedByName: "Calon Warga",
      createdAt: 0,
      members: [],
    },
    {
      id: "d",
      block: "E",
      number: "01",
      address: "Blok E No. 01",
      status: "belum_dihuni",
      createdAt: 0,
      members: [],
    },
  ];

  const now = new Date(2026, 9, 22);

  it("menghitung usia dan kategori umur dengan tepat", () => {
    expect(ageOn("1985-10-22", now)).toBe(41);
    expect(ageOn("1985-10-23", now)).toBe(40);
    expect(ageGroupOf("2015-03-04", now)).toBe("anak");
    expect(ageGroupOf("1990-01-02", now)).toBe("dewasa");
    expect(ageGroupOf("1950-10-24", now)).toBe("lansia");
  });

  it("merekap jumlah rumah, warga, L/P, dan kelompok umur", () => {
    const stats = householdsStats(homes, now);
    expect(stats).toEqual({
      households: 4,
      members: 4,
      male: 2,
      female: 2,
      children: 1,
      adults: 2,
      seniors: 1,
    });
  });

  it("menampilkan nama kepala keluarga tanpa kolom pemilik terpisah", () => {
    expect(headNameOf(homes[0])).toBe("Warga 0");
    expect(headNameOf(homes[3])).toBe("");
  });

  it("mengurutkan ulang tahun terdekat, termasuk yang melewati tahun baru", () => {
    expect(upcomingBirthdays(homes, 7, now).map((moment) => moment.household.address)).toEqual([
      "Blok A No. 05",
      "Blok B No. 07",
    ]);
    expect(upcomingBirthdays([homes[0]], 7, now)[0]).toMatchObject({ daysUntil: 0, age: 41 });
    expect(upcomingBirthdays([homes[1]], 7, now)[0]).toMatchObject({ daysUntil: 2, age: 76 });
    const newYearHome: Household = {
      ...homes[1],
      members: [
        { id: "ny", name: "Warga Baru Tahun", birthDate: "2000-01-02", gender: "L", relation: "Anak" },
      ],
    };
    const wrap = upcomingBirthdays([newYearHome], 3, new Date(2026, 11, 30));
    expect(wrap[0]).toMatchObject({ daysUntil: 3, age: 27 });
  });

  it("mencari rumah dari alamat, nama anggota, dan nomor plat", () => {
    expect(searchHouseholds(homes, "rina").map((home) => home.id)).toEqual(["a"]);
    expect(searchHouseholds(homes, "blok c").map((home) => home.id)).toEqual(["c"]);
    expect(searchHouseholds(homes, "b 1234").map((home) => home.id)).toEqual(["a"]);
  });

  it("memakai kendaraan rumah dan data lama per anggota", () => {
    const withHouseVehicles: Household = {
      ...homes[1],
      vehicles: [{ id: "v-1", type: "Motor", plateNumber: "B 7777 XYZ" }],
    };
    expect(householdVehicles(withHouseVehicles)).toEqual([
      { id: "v-1", type: "Motor", plateNumber: "B 7777 XYZ" },
    ]);
    // Fixture rumah A masih menyimpan kendaraan pada anggotanya.
    expect(householdVehicles(homes[0])).toEqual([
      { id: "legacy-m-car", type: "Mobil", plateNumber: "B 1234 XYZ" },
    ]);
    // Daftar kosong berarti rumah memang tidak punya kendaraan.
    expect(householdVehicles({ ...homes[0], vehicles: [] })).toEqual([]);
    expect(searchHouseholds([withHouseVehicles], "7777").map((home) => home.id)).toEqual([
      "b",
    ]);
  });

  it("membuka semua rumah untuk dipilih akun warga", () => {
    expect(claimableHouseholds(homes).map((home) => home.id)).toEqual(["a", "b", "c", "d"]);
    expect(householdClaimRequests(homes).map((claim) => claim.householdId)).toEqual(["c"]);
    expect(householdClaimRequests(homes)[0]).toMatchObject({
      userId: "u-9",
      name: "Calon Warga",
    });
  });

  it("menerima beberapa akun untuk rumah yang sama", () => {
    const shared: Household = {
      ...homes[0],
      claims: [
        { id: "k1", userId: "u-1", name: "Satu", createdAt: 10 },
        { id: "k2", userId: "u-2", name: "Dua", createdAt: 20 },
      ],
    };
    const requests = householdClaimRequests([shared]);
    expect(requests.map((request) => request.userId)).toEqual(["u-2", "u-1"]);
    expect(requests.map((request) => request.householdId)).toEqual(["a", "a"]);
    expect(myPendingClaim([shared], "u-1")?.name).toBe("Satu");
    expect(myPendingClaim([shared], "u-3")).toBeNull();
  });
});

describe("pesan error", () => {
  it("mengambil pesan asli dari bungkus error Convex", () => {
    const wrapped = new Error(
      "[CONVEX M(kas:create)] [Request ID: abc] Server Error\nUncaught Error: Iuran rumah ini untuk bulan tersebut sudah tercatat.\n    at handler (../convex/kas.ts:87:20)",
    );
    expect(cleanErrorMessage(wrapped)).toBe(
      "Iuran rumah ini untuk bulan tersebut sudah tercatat.",
    );
  });

  it("mempertahankan pesan biasa dan memakai fallback untuk nilai kosong", () => {
    expect(cleanErrorMessage(new Error("Sesi tidak valid."))).toBe("Sesi tidak valid.");
    expect(cleanErrorMessage(undefined, "Gagal menyimpan.")).toBe("Gagal menyimpan.");
  });
});

describe("poling", () => {
  const poll: Poll = {
    id: "poll-1",
    question: "Prioritas kas?",
    description: "",
    options: [
      { id: "a", label: "Lampu" },
      { id: "b", label: "Pos" },
    ],
    votes: [
      { userId: "u1", optionId: "a", votedAt: 1 },
      { userId: "u2", optionId: "a", votedAt: 2 },
      { userId: "u3", optionId: "b", votedAt: 3 },
    ],
    status: "aktif",
    closesAt: "2026-10-30T00:00:00.000Z",
    createdAt: 0,
    createdByName: "Ratna",
  };

  it("menghitung suara dan persentase", () => {
    const tally = tallyPoll(poll);
    expect(tally.total).toBe(3);
    expect(tally.counts).toEqual({ a: 2, b: 1 });
    expect(tally.shares.a).toBeCloseTo(2 / 3);
    expect(tally.leadingOptionId).toBe("a");
    expect(tally.tie).toBe(false);
  });

  it("menolak suara ganda dan poling yang ditutup", () => {
    expect(canVote(poll, "u1", new Date("2026-10-22").getTime())).toBe(false);
    expect(canVote(poll, "u9", new Date("2026-10-22").getTime())).toBe(true);
    expect(canVote(poll, "u9", new Date("2026-11-01").getTime())).toBe(false);
    expect(isPollOpen({ ...poll, status: "selesai" })).toBe(false);
  });
});

describe("akses", () => {
  it("hanya admin yang dapat mengelola data", () => {
    expect(canManage("admin")).toBe(true);
    expect(canManage("warga")).toBe(false);
    expect(canManage(null)).toBe(false);
  });

  it("pengurus di mode warga kehilangan alat pengurus tetapi tetap warga", () => {
    expect(effectiveRole("admin", "pengurus")).toBe("admin");
    expect(effectiveRole("admin", "warga")).toBe("warga");
    expect(effectiveRole("warga", "warga")).toBe("warga");
    expect(canManage(effectiveRole("admin", "warga"))).toBe(false);
    expect(canManage(effectiveRole("admin", "pengurus"))).toBe(true);
  });

  it("warga hanya boleh mengubah data miliknya", () => {
    expect(() => assertOwnerOrAdmin("warga", "u1", "u1")).not.toThrow();
    expect(() => assertOwnerOrAdmin("warga", "u1", "u2")).toThrow();
    expect(() => assertOwnerOrAdmin("admin", "u1", "u2")).not.toThrow();
  });
});

describe("blok rumah", () => {
  it("menyediakan blok default A–K", () => {
    expect(DEFAULT_BLOCKS).toEqual("ABCDEFGHIJK".split(""));
  });

  it("menormalkan huruf, membuang duplikat dan nilai tidak valid", () => {
    expect(normalizeBlocks(["b", "A", "a", "12", "L-1", " c "])).toEqual(["A", "B", "C"]);
    expect(normalizeBlocks(["", " ", "!!"])).toEqual([]);
  });
});
