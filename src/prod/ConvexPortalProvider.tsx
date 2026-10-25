import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import {
  DEFAULT_SETTINGS,
  PortalContext,
  type PortalActions,
  type PortalValue,
} from "../app/portal";
import { PENDING_HOUSEHOLD_KEY, apiRefs } from "./apiRefs";
import { CamelliaGlyph } from "../components/BrandMark";
import { markSignOutRequested } from "./session";
import { queueFailedWrites } from "./actionQueue";
import { setWriteRunner } from "./writeQueue";
import type { Role, User } from "../types";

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

  useEffect(() => {
    if (me !== null) return;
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
  }, [me, ensureProfile]);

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

  return <PortalDataProvider me={me}>{children}</PortalDataProvider>;
}

function PortalDataProvider({ me, children }: { me: User; children: ReactNode }) {
  const { signOut } = useAuthActions();

  const households = useQuery(apiRefs.households);
  const householdSave = useMutation(apiRefs.householdSave);
  const householdRemove = useMutation(apiRefs.householdRemove);
  const claimHousehold = useMutation(apiRefs.claimHousehold);
  const reviewClaim = useMutation(apiRefs.reviewClaim);
  const saveFamily = useMutation(apiRefs.saveFamily);
  const saveVehicles = useMutation(apiRefs.saveVehicles);
  const admins = useQuery(apiRefs.admins);
  const settings = useQuery(apiRefs.settings);

  const kas = useQuery(apiRefs.kasList);
  const deposits = useQuery(apiRefs.deposits);
  const leaderboard = useQuery(apiRefs.leaderboard);
  const posts = useQuery(apiRefs.infoList);
  const agenda = useQuery(apiRefs.agendaList);
  const gallery = useQuery(apiRefs.galleryList);
  const polls = useQuery(apiRefs.pollsList);

  const profileUpdate = useMutation(apiRefs.updateProfile);
  const addAdmin = useMutation(apiRefs.addAdmin);
  const changePassword = useAction(apiRefs.changePassword);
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

  // Rumah yang dipilih pada formulir pendaftaran ditautkan setelah profil siap
  // dan pengurus menyetujuinya melalui menu Warga.
  useEffect(() => {
    if (!me || me.householdId || me.role === "admin") return;
    const pending = window.localStorage.getItem(PENDING_HOUSEHOLD_KEY);
    if (!pending) return;
    window.localStorage.removeItem(PENDING_HOUSEHOLD_KEY);
    claimHousehold({ householdId: pending }).catch(() => undefined);
  }, [me, claimHousehold]);

  const actions = useMemo<PortalActions>(
    () => ({
      // Production accounts are created through the Convex Auth login form,
      // so the role-switch helper is intentionally a no-op here.
      signInAs: (_role: Role) => undefined,
      signOut: () => {
        markSignOutRequested();
        void signOut();
      },
      updateProfile: async (input) => {
        await profileUpdate({
          name: input.name,
          email: input.email,
          ...(input.phone ? { phone: input.phone } : {}),
        });
      },
      changePassword: async (currentPassword, newPassword) => {
        await changePassword({ currentPassword, newPassword });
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
      changePassword,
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
      signOut,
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
      user: me,
      users: admins ?? [me],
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
      admins,
      agenda,
      deposits,
      gallery,
      households,
      kas,
      leaderboard,
      loading,
      me,
      polls,
      posts,
      settings,
    ],
  );

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
}
