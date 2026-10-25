import { useMemo, useState, type ReactNode } from "react";
import {
  DEFAULT_SETTINGS,
  PortalContext,
  type PortalActions,
  type PortalValue,
} from "../app/portal";
import { ADMIN_ONLY_MESSAGE, canManage, effectiveRole } from "../domain/access";
import { ageOn, householdAddress, householdVehicles, normalizeBlocks } from "../domain/households";
import { paymentNoteForStatus } from "../domain/kas";
import { isPollOpen, voteOf } from "../domain/polls";
import { wasteLeaderboard } from "../domain/waste";
import { formatMonth, todayISO } from "../domain/format";
import type {
  AgendaItem,
  AppSettings,
  GalleryItem,
  Household,
  HouseholdMember,
  HouseholdVehicle,
  InfoPost,
  KasStatus,
  KasTransaction,
  Poll,
  Role,
  User,
  ViewMode,
  WasteDeposit,
} from "../types";
import { createSeed } from "./seed";

let sequence = 0;

function nextId(prefix: string): string {
  sequence += 1;
  return `${prefix}-${Date.now().toString(36)}-${sequence}`;
}

function requireText(value: string, label: string): string {
  const trimmed = value.trim();
  if (!trimmed) throw new Error(`${label} wajib diisi.`);
  return trimmed;
}

function requirePositive(value: number, label: string): number {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${label} harus lebih besar dari nol.`);
  }
  return value;
}

function normalizePlate(value: string | undefined): string | undefined {
  const plate = value?.trim().toUpperCase();
  return plate ? plate : undefined;
}

export function DemoPortalProvider({ children }: { children: ReactNode }) {
  const [seed] = useState(createSeed);
  const [households, setHouseholds] = useState<Household[]>(seed.households);
  const [users, setUsers] = useState<User[]>(seed.users);
  const [, setPasswords] = useState<Record<string, string>>(() =>
    Object.fromEntries(seed.users.map((user) => [user.email, "camellian123"])),
  );
  const [currentUserId, setCurrentUserId] = useState<string | null>("u-warga");
  const [viewMode, setViewModeState] = useState<ViewMode>("pengurus");
  const [kas, setKas] = useState<KasTransaction[]>(seed.kas);
  const [deposits, setDeposits] = useState<WasteDeposit[]>(seed.deposits);
  const [settings, setSettings] = useState<AppSettings>(seed.settings);
  const [posts, setPosts] = useState<InfoPost[]>(seed.posts);
  const [agenda, setAgenda] = useState<AgendaItem[]>(seed.agenda);
  const [gallery, setGallery] = useState<GalleryItem[]>(seed.gallery);
  const [polls, setPolls] = useState<Poll[]>(seed.polls);

  const account = users.find((candidate) => candidate.id === currentUserId) ?? null;
  const isAdminAccount = account?.role === "admin";
  // `user.role` mengikuti mode, jadi seluruh gerbang izin yang sudah ada
  // (nav, tombol, aksi) ikut berpindah tanpa aturan ganda.
  const mode: ViewMode = isAdminAccount ? viewMode : "warga";
  const user = account ? { ...account, role: effectiveRole(account.role, mode) } : null;

  function requireAdmin(): User {
    if (!canManage(user?.role)) throw new Error(ADMIN_ONLY_MESSAGE);
    return user as User;
  }

  function requireUser(): User {
    if (!user) throw new Error("Silakan masuk terlebih dahulu.");
    return user;
  }

  function resolveHousehold(householdId?: string): Household {
    const member = requireUser();
    const targetId = householdId || member.householdId;
    if (!targetId) {
      throw new Error("Pilih rumah terlebih dahulu agar setoran tercatat.");
    }
    const household = households.find((item) => item.id === targetId);
    if (!household) throw new Error("Rumah tidak ditemukan pada direktori.");
    if (!canManage(member.role) && targetId !== member.householdId) {
      throw new Error("Anda hanya dapat mencatat untuk rumah sendiri.");
    }
    return household;
  }

  const actions: PortalActions = {
    setViewMode(next) {
      if (!isAdminAccount) return;
      setViewModeState(next);
    },
    signInAs(role: Role) {
      const match =
        role === "admin"
          ? users.find((candidate) => candidate.role === "admin")
          : users.find((candidate) => candidate.id === "u-warga") ??
            users.find((candidate) => candidate.role === "warga");
      setCurrentUserId(match?.id ?? null);
      setViewModeState(role === "admin" ? "pengurus" : "warga");
    },
    signInAsUser(id) {
      const match = users.find((candidate) => candidate.id === id);
      if (!match) return;
      setCurrentUserId(match.id);
      setViewModeState(match.role === "admin" ? "pengurus" : "warga");
    },
    signOut() {
      setCurrentUserId(null);
    },
    async updateProfile(input) {
      const member = requireUser();
      const name = requireText(input.name, "Nama");
      const email = requireText(input.email, "Email").toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error("Format email belum benar.");
      }
      if (users.some((candidate) => candidate.id !== member.id && candidate.email === email)) {
        throw new Error("Email sudah dipakai akun lain.");
      }
      setUsers((current) =>
        current.map((candidate) =>
          candidate.id === member.id
            ? {
                ...candidate,
                name,
                email,
                phone: input.phone?.trim() || undefined,
              }
            : candidate,
        ),
      );
      setPasswords((current) => {
        const password = current[member.email] ?? "camellian123";
        const next = { ...current, [email]: password };
        delete next[member.email];
        return next;
      });
    },
    async updateUsername(username) {
      const member = requireUser();
      const clean = username.trim();
      if (clean.length < 3) throw new Error("Username minimal 3 karakter.");
      if (clean.length > 24) throw new Error("Username maksimal 24 karakter.");
      if (!/^[A-Za-z0-9._-]+$/.test(clean)) {
        throw new Error("Username hanya boleh huruf, angka, titik, garis bawah, dan tanda hubung.");
      }
      setUsers((current) =>
        current.map((candidate) =>
          candidate.id === member.id ? { ...candidate, username: clean } : candidate,
        ),
      );
    },
    async addAdmin(input) {
      requireAdmin();
      const name = requireText(input.name, "Nama pengurus");
      const email = requireText(input.email, "Email").toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error("Format email belum benar.");
      }
      if (users.some((candidate) => candidate.email === email)) {
        throw new Error("Email sudah terdaftar.");
      }
      const admin: User = {
        id: nextId("pengurus"),
        name,
        email,
        role: "admin",
        unit: "Pengurus Cluster Camellia",
        joinedAt: todayISO(),
      };
      setUsers((current) => [...current, admin]);
      setPasswords((current) => ({ ...current, [email]: "camellian123" }));
    },
    async saveSettings(input) {
      requireAdmin();
      const kasNominal = Math.round(requirePositive(input.kasNominal, "Nominal kas"));
      const minyakPerLiter = Math.round(requirePositive(input.minyakPerLiter, "Harga minyak"));
      const botolPerKg = Math.round(requirePositive(input.botolPerKg, "Harga botol"));
      if (input.iconDataUrl && input.iconDataUrl.length > 400_000) {
        throw new Error("Ukuran ikon terlalu besar. Gunakan gambar di bawah 300 KB.");
      }
      const blocks = normalizeBlocks(input.blocks);
      if (blocks.length === 0) throw new Error("Minimal satu blok rumah harus aktif.");
      setSettings({
        kasNominal,
        minyakPerLiter,
        botolPerKg,
        blocks,
        iconDataUrl: input.iconDataUrl?.trim() || undefined,
      });
    },
    async saveHousehold(input) {
      requireAdmin();
      const block = requireText(input.block, "Blok").toUpperCase();
      const number = requireText(input.number, "Nomor rumah");
      const address = householdAddress(block, number);
      if (households.some((item) => item.id !== input.id && item.address === address)) {
        throw new Error("Rumah dengan blok dan nomor itu sudah terdaftar.");
      }
      if (input.id) {
        setHouseholds((current) =>
          current.map((item) =>
            item.id === input.id ? { ...item, block, number, address } : item,
          ),
        );
        setUsers((current) =>
          current.map((candidate) =>
            candidate.householdId === input.id ? { ...candidate, unit: address } : candidate,
          ),
        );
        return;
      }
      const household: Household = {
        id: nextId("rumah"),
        block,
        number,
        address,
        members: [],
        status: "belum_dihuni",
        createdAt: Date.now(),
      };
      setHouseholds((current) => [...current, household]);
    },
    async deleteHousehold(id) {
      requireAdmin();
      const linkedUser = users.find((candidate) => candidate.householdId === id);
      if (linkedUser) {
        throw new Error(`Rumah masih terhubung ke akun ${linkedUser.name}.`);
      }
      if (deposits.some((deposit) => deposit.householdId === id)) {
        throw new Error("Rumah memiliki riwayat setoran limbah dan tidak dapat dihapus.");
      }
      setHouseholds((current) => current.filter((household) => household.id !== id));
    },
    async claimHousehold(id) {
      const member = requireUser();
      if (canManage(member.role)) {
        throw new Error("Akun pengurus tidak memilih rumah warga.");
      }
      if (member.householdId) throw new Error("Akun Anda sudah terhubung ke rumah.");
      const household = households.find((item) => item.id === id);
      if (!household) throw new Error("Rumah tidak ditemukan.");

      const alreadyPending = households.some(
        (item) =>
          (item.claims ?? []).some((claim) => claim.userId === member.id) ||
          (item.status === "menunggu" &&
            !item.claims?.length &&
            item.claimedByUserId === member.id),
      );
      if (alreadyPending) {
        throw new Error("Akun Anda sudah mengajukan rumah. Tunggu keputusan pengurus.");
      }

      const stored = household.claims ?? [];
      const legacy =
        household.status === "menunggu" && household.claimedByUserId && stored.length === 0
          ? [
              {
                id: `legacy-${household.id}`,
                userId: household.claimedByUserId,
                name: household.claimedByName ?? "Warga",
                createdAt: household.claimedAt ?? household.createdAt,
              },
            ]
          : [];
      const createdAt = Date.now();
      const claim = {
        id: nextId("claim"),
        userId: member.id,
        name: member.name,
        createdAt,
      };
      const wasEmpty = household.status === "belum_dihuni";

      setHouseholds((current) =>
        current.map((item) =>
          item.id === id
            ? {
                ...item,
                claims: [...legacy, ...stored, claim],
                ...(wasEmpty
                  ? {
                      status: "menunggu" as const,
                      claimedByUserId: member.id,
                      claimedByName: member.name,
                      claimedAt: createdAt,
                    }
                  : {}),
              }
            : item,
        ),
      );
    },
    async reviewClaim(id, userId, approve) {
      requireAdmin();
      const household = households.find((item) => item.id === id);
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

      const claimant = users.find((item) => item.id === userId);
      if (!claimant) throw new Error("Profil akun pengaju belum siap.");

      if (approve) {
        if (claimant.householdId && claimant.householdId !== id) {
          throw new Error("Akun ini sudah terhubung ke rumah lain.");
        }
        setHouseholds((current) =>
          current.map((item) =>
            item.id === id
              ? {
                  ...item,
                  claims: claims.filter((entry) => entry.userId !== userId),
                  status: "terverifikasi",
                  ...(item.claimedByUserId
                    ? {}
                    : {
                        claimedByUserId: userId,
                        claimedByName: claimant.name,
                        claimedAt: Date.now(),
                      }),
                }
              : item,
          ),
        );
        setUsers((current) =>
          current.map((candidate) =>
            candidate.id === userId
              ? { ...candidate, householdId: id, unit: household.address }
              : candidate,
          ),
        );
        return;
      }

      const remaining = claims.filter((entry) => entry.userId !== userId);
      const reset = household.status === "menunggu" && remaining.length === 0;
      setHouseholds((current) =>
        current.map((item) =>
          item.id === id
            ? {
                ...item,
                claims: remaining,
                ...(reset
                  ? {
                      status: "belum_dihuni",
                      claimedByUserId: undefined,
                      claimedByName: undefined,
                      claimedAt: undefined,
                    }
                  : {}),
              }
            : item,
        ),
      );
    },
    async saveFamily(input) {
      const member = requireUser();
      const household =
        canManage(member.role) && input.householdId
          ? households.find((item) => item.id === input.householdId)
          : households.find((item) => item.id === member.householdId);
      if (!household) throw new Error("Akun Anda belum terhubung ke rumah.");
      if (input.members.length === 0) {
        throw new Error("Minimal satu anggota keluarga harus didata.");
      }
      const members: HouseholdMember[] = input.members.map((item) => {
        const name = requireText(item.name, "Nama anggota");
        const birthDate = requireText(item.birthDate, `Tanggal lahir ${name}`);
        const age = ageOn(birthDate);
        if (age < 0) throw new Error(`Tanggal lahir ${name} tidak boleh di masa depan.`);
        if (age > 120) throw new Error(`Tanggal lahir ${name} tidak masuk akal.`);
        return {
          id: item.id || nextId("anggota"),
          name,
          birthDate,
          gender: item.gender,
          relation: requireText(item.relation, `Hubungan ${name}`),
        };
      });
      // Data kendaraan lama yang masih menempel pada anggota dipindahkan ke rumah.
      const migrated =
        household.vehicles === undefined
          ? householdVehicles(household).map((vehicle) => ({
              ...vehicle,
              id: nextId("kendaraan"),
            }))
          : null;
      setHouseholds((current) =>
        current.map((item) =>
          item.id === household.id
            ? { ...item, members, ...(migrated ? { vehicles: migrated } : {}) }
            : item,
        ),
      );
    },
    async saveVehicles(input) {
      const member = requireUser();
      const household =
        canManage(member.role) && input.householdId
          ? households.find((item) => item.id === input.householdId)
          : households.find((item) => item.id === member.householdId);
      if (!household) throw new Error("Akun Anda belum terhubung ke rumah.");
      const plates = new Set<string>();
      const vehicles: HouseholdVehicle[] = input.vehicles.map((item) => {
        const type = requireText(item.type, "Jenis kendaraan");
        const plateNumber = normalizePlate(item.plateNumber);
        if (plateNumber) {
          if (plates.has(plateNumber)) {
            throw new Error(`Nomor plat ${plateNumber} tercatat lebih dari sekali.`);
          }
          plates.add(plateNumber);
        }
        return {
          id: item.id || nextId("kendaraan"),
          type,
          ...(plateNumber ? { plateNumber } : {}),
        };
      });
      setHouseholds((current) =>
        current.map((item) => (item.id === household.id ? { ...item, vehicles } : item)),
      );
    },
    async addKas(input) {
      const admin = requireAdmin();
      const amount = Math.round(requirePositive(input.amount, "Nominal"));
      const category = requireText(input.category, "Kategori");
      const isIuran = input.kind === "masuk" && category.toLowerCase() === "iuran warga";
      const household = input.householdId
        ? households.find((item) => item.id === input.householdId)
        : undefined;
      if (isIuran && !household) {
        throw new Error("Pilih rumah pembayar iuran.");
      }
      // Tanggal transaksi menentukan periode iuran, termasuk saat mencatat data lama.
      const period = isIuran ? input.date.slice(0, 7) : undefined;
      if (period && household) {
        const duplicate = kas.find(
          (transaction) =>
            transaction.householdId === household.id &&
            transaction.period === period &&
            transaction.category === "Iuran Warga" &&
            transaction.status !== "ditolak",
        );
        if (duplicate) {
          throw new Error(
            duplicate.status === "menunggu"
              ? "Iuran bulan ini sedang menunggu verifikasi pengurus."
              : "Iuran rumah ini untuk bulan tersebut sudah tercatat.",
          );
        }
      }
      const transaction: KasTransaction = {
        id: nextId("kas"),
        date: input.date,
        kind: input.kind,
        category,
        description: requireText(input.description, "Keterangan"),
        amount,
        status: "terverifikasi",
        method: input.method,
        ...(period ? { period } : {}),
        note: input.note?.trim() || undefined,
        proof: input.proof?.trim() || undefined,
        householdId: household?.id,
        householdLabel: household?.address,
        createdByName: admin.name,
        createdAt: Date.now(),
        verifiedByName: admin.name,
        verifiedAt: Date.now(),
      };
      setKas((current) => [transaction, ...current]);
    },
    async deleteKas(id) {
      requireAdmin();
      setKas((current) => current.filter((transaction) => transaction.id !== id));
    },
    async payKas(input) {
      const member = requireUser();
      if (canManage(member.role)) {
        throw new Error("Pembayaran iuran dilakukan dari akun warga.");
      }
      if (!member.householdId) {
        throw new Error("Akun Anda belum terhubung ke rumah.");
      }
      const household = households.find((item) => item.id === member.householdId);
      if (!household) throw new Error("Rumah tidak ditemukan.");
      const duplicate = kas.find(
        (transaction) =>
          transaction.householdId === household.id &&
          transaction.period === input.period &&
          transaction.category === "Iuran Warga" &&
          transaction.status !== "ditolak",
      );
      if (duplicate) {
        throw new Error(
          duplicate.status === "menunggu"
            ? "Pembayaran bulan ini sedang menunggu verifikasi pengurus."
            : "Iuran bulan ini sudah tercatat lunas.",
        );
      }
      const transaction: KasTransaction = {
        id: nextId("kas"),
        date: todayISO(),
        kind: "masuk",
        category: "Iuran Warga",
        description: `Iuran ${formatMonth(input.period)} ${household.address}`,
        amount: settings.kasNominal,
        status: "menunggu",
        method: input.method,
        period: input.period,
        note: input.note?.trim() || "Dibayar melalui portal",
        householdId: household.id,
        householdLabel: household.address,
        createdByName: member.name,
        createdAt: Date.now(),
      };
      setKas((current) => [transaction, ...current]);
    },
    async setKasStatus(id, status: KasStatus) {
      const admin = requireAdmin();
      if (status === "menunggu") throw new Error("Status verifikasi tidak valid.");
      setKas((current) =>
        current.map((transaction) =>
          transaction.id === id
            ? {
                ...transaction,
                status,
                note: paymentNoteForStatus(
                  transaction.note,
                  status as "terverifikasi" | "ditolak",
                ),
                verifiedByName: status === "terverifikasi" ? admin.name : undefined,
                verifiedAt: Date.now(),
              }
            : transaction,
        ),
      );
    },
    async addDeposit(input) {
      const member = requireUser();
      const household = resolveHousehold(input.householdId);
      const minyakMl = Math.round(input.minyakMl || 0);
      const botolGr = Math.round(input.botolGr || 0);
      if (minyakMl <= 0 && botolGr <= 0) {
        throw new Error("Isi minimal salah satu: minyak atau botol plastik.");
      }
      if (minyakMl > 200_000) throw new Error("Minyak maksimal 200 liter per setoran.");
      if (botolGr > 200_000) throw new Error("Botol maksimal 200 kg per setoran.");
      const deposit: WasteDeposit = {
        id: nextId("setor"),
        householdId: household.id,
        householdLabel: household.address,
        recordedById: member.id,
        recordedByName: member.name,
        date: input.date,
        minyakMl,
        botolGr,
        status: "terverifikasi",
        note: input.note?.trim() || undefined,
        createdAt: Date.now(),
      };
      setDeposits((current) => [deposit, ...current]);
    },
    async recordWasteSale(input) {
      const admin = requireAdmin();
      const amount = Math.round(requirePositive(input.amount, "Nominal penjualan"));
      const minyakMl = Math.max(0, Math.round(input.minyakMl || 0));
      const botolGr = Math.max(0, Math.round(input.botolGr || 0));
      if (minyakMl <= 0 && botolGr <= 0) {
        throw new Error("Isi volume minyak atau berat botol yang dijual.");
      }
      const parts = [
        minyakMl > 0 ? `${(minyakMl / 1000).toLocaleString("id-ID")} L minyak` : null,
        botolGr > 0 ? `${(botolGr / 1000).toLocaleString("id-ID")} kg botol` : null,
      ].filter(Boolean);
      const transaction: KasTransaction = {
        id: nextId("kas"),
        date: input.date,
        kind: "masuk",
        category: "Penjualan Limbah",
        description: `Penjualan ${parts.join(" & ")}`,
        amount,
        status: "terverifikasi",
        method: "tunai",
        note: input.note?.trim() || undefined,
        createdByName: admin.name,
        createdAt: Date.now(),
        verifiedByName: admin.name,
        verifiedAt: Date.now(),
      };
      setKas((current) => [transaction, ...current]);
    },
    async savePost(input) {
      const admin = requireAdmin();
      const post: InfoPost = {
        id: input.id ?? nextId("info"),
        title: requireText(input.title, "Judul"),
        category: input.category,
        excerpt: requireText(input.excerpt, "Ringkasan"),
        body: requireText(input.body, "Isi informasi"),
        publishedAt: new Date().toISOString().slice(0, 10),
        pinned: input.pinned,
        author: admin.name,
      };
      setPosts((current) => {
        if (!input.id) return [post, ...current];
        return current.map((existing) =>
          existing.id === input.id
            ? { ...existing, ...post, publishedAt: existing.publishedAt }
            : existing,
        );
      });
    },
    async deletePost(id) {
      requireAdmin();
      setPosts((current) => current.filter((post) => post.id !== id));
    },
    async saveAgenda(input) {
      requireAdmin();
      const title = requireText(input.title, "Nama kegiatan");
      const location = requireText(input.location, "Lokasi");
      const description = requireText(input.description, "Deskripsi");
      setAgenda((current) => {
        if (input.id) {
          return current.map((item) =>
            item.id === input.id
              ? {
                  ...item,
                  title,
                  date: input.date,
                  startTime: input.startTime,
                  endTime: input.endTime,
                  location,
                  description,
                  category: input.category,
                }
              : item,
          );
        }
        const item: AgendaItem = {
          id: nextId("agenda"),
          title,
          date: input.date,
          startTime: input.startTime,
          endTime: input.endTime,
          location,
          description,
          category: input.category,
          rsvps: [],
        };
        return [item, ...current];
      });
    },
    async deleteAgenda(id) {
      requireAdmin();
      setAgenda((current) => current.filter((item) => item.id !== id));
    },
    async setRsvp(agendaId, attending, guestCount) {
      const member = requireUser();
      const safeGuests = Math.max(0, Math.min(10, Math.round(guestCount)));
      setAgenda((current) =>
        current.map((item) => {
          if (item.id !== agendaId) return item;
          const others = item.rsvps.filter((rsvp) => rsvp.userId !== member.id);
          return {
            ...item,
            rsvps: [
              ...others,
              { userId: member.id, name: member.name, attending, guestCount: safeGuests },
            ],
          };
        }),
      );
    },
    async saveGallery(input) {
      requireAdmin();
      const item: GalleryItem = {
        id: input.id ?? nextId("galeri"),
        title: requireText(input.title, "Judul album"),
        date: input.date,
        category: requireText(input.category, "Kategori"),
        description: requireText(input.description, "Deskripsi"),
        imageUrl: input.imageUrl?.trim() || undefined,
        cover: ["teal", "amber", "indigo"][Math.floor(Math.random() * 3)],
      };
      setGallery((current) => {
        if (!input.id) return [item, ...current];
        return current.map((existing) =>
          existing.id === input.id ? { ...existing, ...item } : existing,
        );
      });
    },
    async deleteGallery(id) {
      requireAdmin();
      setGallery((current) => current.filter((item) => item.id !== id));
    },
    async createPoll(input) {
      requireAdmin();
      const options = input.options
        .map((label) => label.trim())
        .filter(Boolean)
        .map((label, index) => ({ id: `opt-${Date.now()}-${index}`, label }));
      if (options.length < 2) throw new Error("Poling butuh minimal dua opsi.");
      const poll: Poll = {
        id: nextId("poll"),
        question: requireText(input.question, "Pertanyaan"),
        description: input.description.trim(),
        options,
        votes: [],
        status: isPollOpen({
          id: "x",
          question: "",
          description: "",
          options,
          votes: [],
          status: "aktif",
          closesAt: input.closesAt,
          createdAt: 0,
          createdByName: "",
        })
          ? "aktif"
          : "selesai",
        closesAt: input.closesAt,
        createdAt: Date.now(),
        createdByName: requireAdmin().name,
      };
      setPolls((current) => [poll, ...current]);
    },
    async votePoll(pollId, optionId) {
      const member = requireUser();
      setPolls((current) =>
        current.map((poll) => {
          if (poll.id !== pollId) return poll;
          if (!isPollOpen(poll)) throw new Error("Poling sudah ditutup.");
          if (voteOf(poll, member.id)) throw new Error("Anda sudah memberikan suara.");
          if (!poll.options.some((option) => option.id === optionId)) {
            throw new Error("Opsi poling tidak dikenal.");
          }
          return {
            ...poll,
            votes: [
              ...poll.votes,
              { userId: member.id, optionId, votedAt: Date.now() },
            ],
          };
        }),
      );
    },
    async setPollStatus(pollId, status) {
      requireAdmin();
      setPolls((current) =>
        current.map((poll) => (poll.id === pollId ? { ...poll, status } : poll)),
      );
    },
    async deletePoll(pollId) {
      requireAdmin();
      setPolls((current) => current.filter((poll) => poll.id !== pollId));
    },
  };

  const visibleKas = useMemo(() => {
    if (canManage(user?.role)) return kas;
    return kas.map((transaction) =>
      transaction.householdId && transaction.householdId !== user?.householdId
        ? {
            ...transaction,
            householdId: undefined,
            householdLabel: undefined,
            createdByName: "Warga",
          }
        : transaction,
    );
  }, [kas, user?.householdId, user?.role]);

  const leaderboard = useMemo(
    () => wasteLeaderboard(deposits, households, settings),
    [deposits, households, settings],
  );

  const value = useMemo<PortalValue>(
    () => ({
      mode: "preview",
      viewMode: mode,
      isAdminAccount,
      user,
      users,
      accounts: users.map((candidate) => ({
        id: candidate.id,
        name: candidate.name,
        username: candidate.username ?? "",
        email: candidate.email,
        role: candidate.role,
        unit: candidate.unit,
      })),
      loading: false,
      error: null,
      households,
      kas: visibleKas,
      deposits,
      settings: settings ?? DEFAULT_SETTINGS,
      posts,
      agenda,
      gallery,
      polls,
      leaderboard,
      actions,
    }),
    [
      actions,
      agenda,
      deposits,
      gallery,
      households,
      isAdminAccount,
      leaderboard,
      mode,
      polls,
      posts,
      settings,
      user,
      users,
      visibleKas,
    ],
  );

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
}
