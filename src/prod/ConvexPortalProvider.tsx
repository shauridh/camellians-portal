import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useMutation, useQuery } from "convex/react";
import { useClerk } from "@clerk/react";
import {
  DEFAULT_SETTINGS,
  PortalContext,
  type PortalActions,
  type PortalValue,
} from "../app/portal";
import { apiRefs } from "./apiRefs";
import { CamelliaGlyph } from "../components/BrandMark";
import { Button } from "../components/ui";
import { markSignOutRequested } from "./session";
import { queueFailedWrites } from "./actionQueue";
import { setWriteRunner } from "./writeQueue";
import type { Role, User, ViewMode } from "../types";

/** Pilihan mode bertahan di perangkat ini per akun, bukan di server. */
const VIEW_MODE_KEY = "camellian:view-mode";

function viewModeKey(accountId: string): string {
  return `${VIEW_MODE_KEY}:${accountId}`;
}

function readViewMode(accountId: string): ViewMode {
  try {
    return window.localStorage.getItem(viewModeKey(accountId)) === "warga"
      ? "warga"
      : "pengurus";
  } catch {
    // Mode privat atau penyimpanan diblokir: mulai dari mode pengurus.
    return "pengurus";
  }
}

function ProfileSplash({ label }: { label: string }) {
  return (
    <div className="splash">
      <span className="splash-mark" aria-hidden="true">
        <CamelliaGlyph size={30} />
      </span>
      <p role="status">{label}</p>
    </div>
  );
}

/**
 * Menunggu profil siap sebelum query domain dipasang. Tanpa gerbang ini, query
 * seperti households/kas berjalan lebih dulu dan ditolak backend karena profil
 * belum dibuat, sehingga pendaftaran pertama berakhir dengan layar kosong.
 */
export function ConvexPortalProvider({ children }: { children: ReactNode }) {
  const me = useQuery(apiRefs.me);
  const ensureProfile = useMutation(apiRefs.ensureProfile);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [skipHouseStep, setSkipHouseStep] = useState(false);

  // `me === null` berarti profil belum ada. Profil tanpa email terjadi pada akun
  // yang dibuat sebelum token Clerk memuat klaim email; `ensure` mengisinya.
  const needsEnsure = me === null || (me !== undefined && !me.email);

  useEffect(() => {
    if (!needsEnsure) return;
    let active = true;
    ensureProfile({}).catch((error: unknown) => {
      if (!active) return;
      setProfileError(
        error instanceof Error
          ? error.message
          : "Profil warga belum dapat disiapkan. Muat ulang halaman.",
      );
    });
    return () => {
      active = false;
    };
  }, [needsEnsure, ensureProfile]);

  if (profileError) {
    return (
      <div className="splash">
        <h1>Profil warga belum siap</h1>
        <p role="alert">{profileError}</p>
        <p className="splash-hint">
          Muat ulang halaman. Bila masalah berlanjut, hubungi pengurus cluster.
        </p>
      </div>
    );
  }

  if (me === undefined) return <ProfileSplash label="Memeriksa profil warga…" />;
  if (me === null) return <ProfileSplash label="Menyiapkan profil warga…" />;
  if (!skipHouseStep && !me.householdId && me.role === "warga") {
    return <HouseholdStep onSkip={() => setSkipHouseStep(true)} />;
  }

  return <PortalDataProvider me={me}>{children}</PortalDataProvider>;
}

/**
 * Langkah memilih rumah setelah pendaftaran. Pengajuan tetap harus disetujui
 * pengurus; layar ini hanya menggantikan formulir lama yang hilang saat login
 * dipindahkan ke Clerk.
 */
function HouseholdStep({ onSkip }: { onSkip: () => void }) {
  const houses = useQuery(apiRefs.openHouseholds);
  const pendingClaim = useQuery(apiRefs.myClaim);
  const claim = useMutation(apiRefs.claimHousehold);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function pick(id: string) {
    setBusy(id);
    setError(null);
    try {
      await claim({ householdId: id });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Rumah belum dapat dipilih.");
    } finally {
      setBusy(null);
    }
  }

  // Pengajuan yang sudah terkirim tidak boleh tampil sebagai daftar pilihan:
  // warga akan menekan "Pilih" lagi dan mendapat pesan error yang membingungkan.
  if (pendingClaim) {
    return (
      <div className="splash household-step">
        <span className="splash-mark" aria-hidden="true">
          <CamelliaGlyph size={30} />
        </span>
        <h1>Menunggu persetujuan pengurus</h1>
        <p>
          Pengajuan rumah <strong>{pendingClaim.address}</strong> sudah masuk. Pengurus akan
          memverifikasi akun ini; Anda bisa memakai portal setelah disetujui.
        </p>
        <Button variant="ghost" onClick={onSkip}>
          Lihat portal dulu
        </Button>
      </div>
    );
  }

  return (
    <div className="splash household-step">
      <span className="splash-mark" aria-hidden="true">
        <CamelliaGlyph size={30} />
      </span>
      <h1>Pilih rumah Anda</h1>
      <p>Pengurus memverifikasi tiap akun. Satu rumah boleh dipakai beberapa akun keluarga.</p>
      {houses === undefined ? <p role="status">Memuat daftar rumah…</p> : null}
      {houses && houses.length === 0 ? (
        <p>Belum ada rumah terdaftar. Minta pengurus menambahkan blok dan nomor rumah lebih dulu.</p>
      ) : null}
      <ul className="household-picker">
        {(houses ?? []).map((house) => (
          <li key={house.id}>
            <span>
              {house.address}
              {house.status === "belum_dihuni" ? " · kosong" : " · sudah dihuni"}
            </span>
            <Button size="sm" loading={busy === house.id} onClick={() => void pick(house.id)}>
              Pilih
            </Button>
          </li>
        ))}
      </ul>
      {error ? (
        <p role="alert" className="form-error">
          {error}
        </p>
      ) : null}
      <Button variant="ghost" onClick={onSkip}>
        Nanti saja
      </Button>
    </div>
  );
}

function PortalDataProvider({ me, children }: { me: User; children: ReactNode }) {
  const { signOut: clerkSignOut } = useClerk();
  const [viewMode, setViewModeState] = useState<ViewMode>(() => readViewMode(me.id));
  const isAdminAccount = me.role === "admin";
  const mode: ViewMode = isAdminAccount ? viewMode : "warga";
  // `user.role` mengikuti mode sehingga semua gerbang izin yang sudah ada ikut
  // berpindah: mode warga mengembalikan pengalaman warga, bukan setengah admin.
  const user = useMemo<User>(
    () => (isAdminAccount && mode === "warga" ? { ...me, role: "warga" as const } : me),
    [isAdminAccount, me, mode],
  );
  const scopedQuery = useMemo(() => ({ asWarga: mode === "warga" }), [mode]);

  const households = useQuery(apiRefs.households);
  const householdSave = useMutation(apiRefs.householdSave);
  const householdRemove = useMutation(apiRefs.householdRemove);
  const claimHousehold = useMutation(apiRefs.claimHousehold);
  const reviewClaim = useMutation(apiRefs.reviewClaim);
  const saveFamily = useMutation(apiRefs.saveFamily);
  const saveVehicles = useMutation(apiRefs.saveVehicles);
  const admins = useQuery(apiRefs.admins);
  // Daftar akun hanya untuk pengurus; query ini menolak warga dan akan
  // menjatuhkan seluruh portal bila tetap dipanggil.
  const accounts = useQuery(apiRefs.accounts, me.role === "admin" ? {} : "skip");
  const settings = useQuery(apiRefs.settings);

  // Mode warga pada akun pengurus memakai cakupan data warga: mutasi rumah
  // sendiri, bukan seluruh cluster. Server yang menyaring, bukan tampilan.
  const kas = useQuery(apiRefs.kasList, scopedQuery);
  const deposits = useQuery(apiRefs.deposits, scopedQuery);
  const leaderboard = useQuery(apiRefs.leaderboard);
  const posts = useQuery(apiRefs.infoList);
  const agenda = useQuery(apiRefs.agendaList);
  const gallery = useQuery(apiRefs.galleryList);
  const polls = useQuery(apiRefs.pollsList);

  const profileUpdate = useMutation(apiRefs.updateProfile);
  const addAdmin = useMutation(apiRefs.addAdmin);
  const updateUsername = useMutation(apiRefs.updateUsername);
  const settingsSave = useMutation(apiRefs.saveSettings);
  const kasCreate = useMutation(apiRefs.kasCreate);
  const kasRemove = useMutation(apiRefs.kasRemove);
  const kasPay = useMutation(apiRefs.kasPay);
  const kasStatus = useMutation(apiRefs.kasStatus);
  const depositCreate = useMutation(apiRefs.depositCreate);
  const wasteSale = useMutation(apiRefs.wasteSale);
  const infoCreate = useMutation(apiRefs.infoCreate);
  const infoUpdate = useMutation(apiRefs.infoUpdate);
  const infoRemove = useMutation(apiRefs.infoRemove);
  const agendaCreate = useMutation(apiRefs.agendaCreate);
  const agendaUpdate = useMutation(apiRefs.agendaUpdate);
  const agendaRemove = useMutation(apiRefs.agendaRemove);
  const agendaRsvp = useMutation(apiRefs.agendaRsvp);
  const galleryCreate = useMutation(apiRefs.galleryCreate);
  const galleryUpdate = useMutation(apiRefs.galleryUpdate);
  const galleryRemove = useMutation(apiRefs.galleryRemove);
  const pollsCreate = useMutation(apiRefs.pollsCreate);
  const pollsVote = useMutation(apiRefs.pollsVote);
  const pollsStatus = useMutation(apiRefs.pollsStatus);
  const pollsRemove = useMutation(apiRefs.pollsRemove);

  const actions = useMemo<PortalActions>(
    () => ({
      setViewMode: (next) => {
        if (!isAdminAccount) return;
        setViewModeState(next);
        try {
          window.localStorage.setItem(viewModeKey(me.id), next);
        } catch {
          // Pilihan tetap berlaku selama sesi ini walau tidak dapat disimpan.
        }
      },
      // Production accounts are created through the Convex Auth login form,
      // so the role-switch helper is intentionally a no-op here.
      signInAs: (_role: Role) => undefined,
      signOut: () => {
        markSignOutRequested();
        void clerkSignOut();
      },
      updateProfile: async (input) => {
        await profileUpdate({
          name: input.name,
          email: input.email,
          ...(input.phone ? { phone: input.phone } : {}),
        });
      },
      updateUsername: async (username) => {
        await updateUsername({ username });
      },
      addAdmin: async (input) => {
        await addAdmin({ name: input.name, email: input.email });
      },
      saveSettings: async (input) => {
        await settingsSave({
          kasNominal: input.kasNominal,
          minyakPerLiter: input.minyakPerLiter,
          botolPerKg: input.botolPerKg,
          blocks: input.blocks,
          iconDataUrl: input.iconDataUrl ?? "",
        });
      },
      saveHousehold: async (input, clientKey) => {
        await householdSave({
          ...(input.id ? { id: input.id } : {}),
          block: input.block,
          number: input.number,
          ...(clientKey ? { clientKey } : {}),
        });
      },
      deleteHousehold: async (id) => {
        await householdRemove({ id });
      },
      claimHousehold: async (id) => {
        await claimHousehold({ householdId: id });
      },
      reviewClaim: async (householdId, userId, approve) => {
        await reviewClaim({ id: householdId, userId, approve });
      },
      saveFamily: async (input) => {
        await saveFamily({
          members: input.members.map((member) => ({
            ...(member.id ? { id: member.id } : {}),
            name: member.name,
            birthDate: member.birthDate,
            gender: member.gender,
            relation: member.relation,
          })),
        });
      },
      saveVehicles: async (input) => {
        await saveVehicles({
          vehicles: input.vehicles.map((vehicle) => ({
            ...(vehicle.id ? { id: vehicle.id } : {}),
            type: vehicle.type,
            ...(vehicle.plateNumber ? { plateNumber: vehicle.plateNumber } : {}),
          })),
        });
      },
      addKas: async (input, clientKey) => {
        await kasCreate({
          date: input.date,
          kind: input.kind,
          category: input.category,
          description: input.description,
          amount: input.amount,
          ...(input.method ? { method: input.method } : {}),
          ...(input.note ? { note: input.note } : {}),
          ...(input.proof ? { proof: input.proof } : {}),
          ...(input.householdId ? { householdId: input.householdId } : {}),
          ...(clientKey ? { clientKey } : {}),
        });
      },
      deleteKas: async (id) => {
        await kasRemove({ id });
      },
      payKas: async (input, clientKey) => {
        await kasPay({
          period: input.period,
          method: input.method,
          ...(input.note ? { note: input.note } : {}),
          ...(clientKey ? { clientKey } : {}),
        });
      },
      setKasStatus: async (id, status) => {
        if (status === "menunggu") throw new Error("Status verifikasi tidak valid.");
        await kasStatus({ id, status });
      },
      addDeposit: async (input, clientKey) => {
        await depositCreate({
          date: input.date,
          minyakMl: input.minyakMl,
          botolGr: input.botolGr,
          ...(input.householdId ? { householdId: input.householdId } : {}),
          ...(input.note ? { note: input.note } : {}),
          ...(clientKey ? { clientKey } : {}),
        });
      },
      recordWasteSale: async (input, clientKey) => {
        await wasteSale({
          date: input.date,
          minyakMl: input.minyakMl,
          botolGr: input.botolGr,
          amount: input.amount,
          ...(input.note ? { note: input.note } : {}),
          ...(clientKey ? { clientKey } : {}),
        });
      },
      savePost: async (input, clientKey) => {
        if (input.id) {
          await infoUpdate({
            id: input.id,
            title: input.title,
            category: input.category,
            excerpt: input.excerpt,
            body: input.body,
            pinned: input.pinned,
          });
          return;
        }
        await infoCreate({
          title: input.title,
          category: input.category,
          excerpt: input.excerpt,
          body: input.body,
          pinned: input.pinned,
          ...(clientKey ? { clientKey } : {}),
        });
      },
      deletePost: async (id) => {
        await infoRemove({ id });
      },
      saveAgenda: async (input, clientKey) => {
        const payload = {
          title: input.title,
          date: input.date,
          startTime: input.startTime,
          endTime: input.endTime,
          location: input.location,
          description: input.description,
          category: input.category,
        };
        if (input.id) {
          await agendaUpdate({ id: input.id, ...payload });
          return;
        }
        await agendaCreate({ ...payload, ...(clientKey ? { clientKey } : {}) });
      },
      deleteAgenda: async (id) => {
        await agendaRemove({ id });
      },
      setRsvp: async (agendaId, attending, guestCount) => {
        await agendaRsvp({ agendaId, attending, guestCount });
      },
      saveGallery: async (input, clientKey) => {
        const payload = {
          title: input.title,
          date: input.date,
          category: input.category,
          description: input.description,
          ...(input.imageUrl ? { imageUrl: input.imageUrl } : {}),
        };
        if (input.id) {
          await galleryUpdate({ id: input.id, ...payload });
          return;
        }
        await galleryCreate({ ...payload, ...(clientKey ? { clientKey } : {}) });
      },
      deleteGallery: async (id) => {
        await galleryRemove({ id });
      },
      createPoll: async (input, clientKey) => {
        await pollsCreate({
          question: input.question,
          description: input.description,
          options: input.options,
          ...(input.closesAt ? { closesAt: input.closesAt } : {}),
          ...(clientKey ? { clientKey } : {}),
        });
      },
      votePoll: async (pollId, optionId) => {
        await pollsVote({ pollId, optionId });
      },
      setPollStatus: async (pollId, status) => {
        await pollsStatus({ pollId, status });
      },
      deletePoll: async (pollId) => {
        await pollsRemove({ pollId });
      },
    }),
    [
      addAdmin,
      agendaCreate,
      agendaRemove,
      agendaRsvp,
      agendaUpdate,
      updateUsername,
      claimHousehold,
      depositCreate,
      galleryCreate,
      galleryRemove,
      galleryUpdate,
      householdRemove,
      householdSave,
      infoCreate,
      infoRemove,
      infoUpdate,
      kasCreate,
      kasPay,
      kasRemove,
      kasStatus,
      pollsCreate,
      pollsRemove,
      pollsStatus,
      pollsVote,
      profileUpdate,
      reviewClaim,
      saveFamily,
      saveVehicles,
      settingsSave,
      clerkSignOut,
      isAdminAccount,
      me.id,
      wasteSale,
    ],
  );

  const safeActions = useMemo(() => queueFailedWrites(actions), [actions]);

  // The queue replays through the raw actions, so a retry is a normal server
  // call that still enforces auth, ownership, and validation. The stored
  // idempotency key rides along, so a write that already committed is a no-op.
  useEffect(() => {
    setWriteRunner((action, args, key) => {
      const target = (actions as unknown as Record<string, unknown>)[action];
      if (typeof target !== "function") {
        return Promise.reject(new Error(`Aksi ${action} tidak dikenal.`));
      }
      return Promise.resolve(
        (target as (...rest: unknown[]) => unknown)(...args, key),
      ).then(() => undefined);
    });
    return () => setWriteRunner(null);
  }, [actions]);

  const loading =
    households === undefined ||
    admins === undefined ||
    // Warga tidak memanggil daftar akun sama sekali (lihat `accounts` di atas),
    // jadi query yang di-skip tidak boleh menahan layar loading.
    (me.role === "admin" && accounts === undefined) ||
    settings === undefined ||
    kas === undefined ||
    deposits === undefined ||
    leaderboard === undefined ||
    posts === undefined ||
    agenda === undefined ||
    gallery === undefined ||
    polls === undefined;

  const value = useMemo<PortalValue>(
    () => ({
      mode: "production",
      viewMode: mode,
      isAdminAccount,
      user,
      users: admins ?? [me],
      accounts: accounts ?? [],
      loading,
      error: null,
      households: households ?? [],
      kas: kas ?? [],
      deposits: deposits ?? [],
      settings: settings ?? DEFAULT_SETTINGS,
      posts: posts ?? [],
      agenda: agenda ?? [],
      gallery: gallery ?? [],
      polls: polls ?? [],
      leaderboard: leaderboard ?? [],
      actions: safeActions,
    }),
    [
      safeActions,
      accounts,
      admins,
      agenda,
      deposits,
      gallery,
      households,
      kas,
      leaderboard,
      isAdminAccount,
      loading,
      me,
      mode,
      polls,
      posts,
      settings,
      user,
    ],
  );

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
}
