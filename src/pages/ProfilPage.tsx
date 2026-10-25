import { useEffect, useState, type FormEvent } from "react";
import {
  CalendarDays,
  Check,
  Home,
  KeyRound,
  LogOut,
  Mail,
  Pencil,
  Phone,
  Plus,
  ShieldCheck,
  Trash2,
  UserPlus,
  UserRound,
  UsersRound,
} from "lucide-react";
import { usePortal } from "../app/portal";
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHead,
  EmptyState,
  Field,
  IconButton,
  Input,
  Select,
} from "../components/ui";
import { useToast } from "../components/ToastProvider";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { canManage } from "../domain/access";
import {
  VEHICLE_TYPES,
  claimableHouseholds,
  findHousehold,
  householdMembers,
  householdVehicles,
  myPendingClaim,
} from "../domain/households";
import { formatDate } from "../domain/format";
import type { Gender, HouseholdMember, Role } from "../types";

interface MemberRow {
  key: string;
  id?: string;
  name: string;
  birthDate: string;
  gender: Gender;
  relation: string;
}

interface VehicleRow {
  key: string;
  id?: string;
  type: string;
  plateNumber: string;
}

let rowSequence = 0;

function nextKey(): string {
  rowSequence += 1;
  return `row-${rowSequence}`;
}

function toRows(members: HouseholdMember[]): MemberRow[] {
  return members.map((member) => ({
    key: nextKey(),
    id: member.id,
    name: member.name,
    birthDate: member.birthDate,
    gender: member.gender,
    relation: member.relation,
  }));
}

function PreviewRoleSwitch({ role, onPick }: { role: Role; onPick: (role: Role) => void }) {
  return (
    <Card className="transparency-card">
      <CardHead
        title="Uji peran (khusus preview)"
        subtitle="Pada mode produksi, peran dibaca dari backend dan tidak dapat diganti dari sini."
      />
      <div className="card-body">
        <div className="account-actions">
          <Button
            variant={role === "warga" ? "primary" : "secondary"}
            size="sm"
            onClick={() => onPick("warga")}
          >
            <UserRound size={15} /> Masuk sebagai Warga
          </Button>
          <Button
            variant={role === "admin" ? "primary" : "secondary"}
            size="sm"
            onClick={() => onPick("admin")}
          >
            <ShieldCheck size={15} /> Masuk sebagai Admin
          </Button>
        </div>
        <p className="card-note">
          Data preview tersimpan di memori dan kembali ke contoh awal saat halaman dimuat ulang.
        </p>
      </div>
    </Card>
  );
}

function emptyRow(): MemberRow {
  return {
    key: nextKey(),
    name: "",
    birthDate: "",
    gender: "L",
    relation: "Anggota Keluarga",
  };
}

function emptyVehicleRow(): VehicleRow {
  return { key: nextKey(), type: VEHICLE_TYPES[0], plateNumber: "" };
}

export function ProfilPage() {
  const { user, mode, users, households, actions } = usePortal();
  const { push } = useToast();
  const isAdmin = canManage(user?.role);
  const household = findHousehold(households, user?.householdId);
  const pendingClaim = myPendingClaim(households, user?.id);
  const members = householdMembers(household);
  // Semua rumah dapat dipilih; pengurus menyetujui tiap akun. Ini memungkinkan
  // beberapa anggota keluarga memakai akun sendiri pada rumah yang sama.
  const availableHouses = claimableHouseholds(households);

  const [rows, setRows] = useState<MemberRow[]>([]);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [removeTarget, setRemoveTarget] = useState<MemberRow | null>(null);
  const [familyError, setFamilyError] = useState<string | null>(null);
  const [savingFamily, setSavingFamily] = useState(false);

  const [vehicleRows, setVehicleRows] = useState<VehicleRow[]>([]);
  const [vehicleError, setVehicleError] = useState<string | null>(null);
  const [savingVehicles, setSavingVehicles] = useState(false);

  const [claimId, setClaimId] = useState("");
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [profileName, setProfileName] = useState(user?.name ?? "");
  const [profileEmail, setProfileEmail] = useState(user?.email ?? "");
  const [profilePhone, setProfilePhone] = useState(user?.phone ?? "");
  const [profileError, setProfileError] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminError, setAdminError] = useState<string | null>(null);
  const [savingAdmin, setSavingAdmin] = useState(false);

  useEffect(() => {
    const nextRows = toRows(members);
    // A house without members opens straight into one blank editor row.
    const initial = nextRows.length > 0 ? nextRows : [emptyRow()];
    setRows(initial);
    setEditingKey(nextRows.length > 0 ? null : initial[0].key);
    // Only rebuild when the household membership changes.
  }, [household?.id, household?.members.length]);

  useEffect(() => {
    setVehicleRows(
      householdVehicles(household).map((vehicle) => ({
        key: nextKey(),
        id: vehicle.id.startsWith("legacy-") ? undefined : vehicle.id,
        type: vehicle.type,
        plateNumber: vehicle.plateNumber ?? "",
      })),
    );
  }, [household?.id, household?.vehicles]);

  // Switching role in preview (or a profile save elsewhere) changes the user
  // object while this page stays mounted; keep the personal form in sync.
  useEffect(() => {
    setProfileName(user?.name ?? "");
    setProfileEmail(user?.email ?? "");
    setProfilePhone(user?.phone ?? "");
  }, [user?.id, user?.name, user?.email, user?.phone]);

  if (!user) return null;
  const admins = users.filter((candidate) => candidate.role === "admin");

  function updateRow(key: string, patch: Partial<MemberRow>) {
    setRows((current) =>
      current.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    );
  }

  function addRow() {
    if (editingKey) return;
    const row = emptyRow();
    setFamilyError(null);
    setRows((current) => [...current, row]);
    setEditingKey(row.key);
  }

  function startEdit(row: MemberRow) {
    setFamilyError(null);
    setEditingKey(row.key);
  }

  function cancelEdit(row: MemberRow) {
    setFamilyError(null);
    if (!row.id) {
      // Baris baru yang belum disimpan dibuang, bukan disisakan sebagai baris kosong.
      setRows((current) => current.filter((item) => item.key !== row.key));
    } else {
      const source = members.find((member) => member.id === row.id);
      if (source) {
        setRows((current) =>
          current.map((item) =>
            item.key === row.key
              ? {
                  ...item,
                  name: source.name,
                  birthDate: source.birthDate,
                  gender: source.gender,
                  relation: source.relation,
                }
              : item,
          ),
        );
      }
    }
    setEditingKey(null);
  }

  function updateVehicleRow(key: string, patch: Partial<VehicleRow>) {
    setVehicleRows((current) =>
      current.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    );
  }

  function addVehicleRow() {
    setVehicleRows((current) => [...current, emptyVehicleRow()]);
  }

  function removeVehicleRow(key: string) {
    setVehicleRows((current) => current.filter((row) => row.key !== key));
  }

  async function saveVehicleList(event: FormEvent) {
    event.preventDefault();
    if (!household) return setVehicleError("Akun Anda belum terhubung ke rumah.");
    setSavingVehicles(true);
    setVehicleError(null);
    try {
      await actions.saveVehicles({
        householdId: household.id,
        vehicles: vehicleRows.map((row) => ({
          id: row.id,
          type: row.type,
          plateNumber: row.plateNumber.trim() || undefined,
        })),
      });
      push("success", "Kendaraan rumah tersimpan.");
    } catch (caught) {
      setVehicleError(caught instanceof Error ? caught.message : "Gagal menyimpan kendaraan.");
    } finally {
      setSavingVehicles(false);
    }
  }

  function memberPayload(item: MemberRow) {
    return {
      id: item.id,
      name: item.name.trim(),
      birthDate: item.birthDate,
      gender: item.gender,
      relation: item.relation.trim() || "Anggota Keluarga",
    };
  }

  // Simpan selalu mengirim seluruh daftar anggota, sesuai kontrak backend.
  async function persistRows(nextRows: MemberRow[], successMessage: string) {
    setSavingFamily(true);
    setFamilyError(null);
    try {
      await actions.saveFamily({
        householdId: household?.id,
        members: nextRows.map(memberPayload),
      });
      setRows(nextRows.map((item) => ({ ...item, name: item.name.trim() })));
      setEditingKey(null);
      setRemoveTarget(null);
      push("success", successMessage);
    } catch (caught) {
      setFamilyError(caught instanceof Error ? caught.message : "Gagal menyimpan data keluarga.");
    } finally {
      setSavingFamily(false);
    }
  }

  async function saveMember(row: MemberRow) {
    if (!row.name.trim() || !row.birthDate) {
      return setFamilyError("Nama dan tanggal lahir wajib diisi.");
    }
    await persistRows(rows, "Data anggota keluarga tersimpan.");
  }

  async function removeMember(row: MemberRow) {
    if (rows.length <= 1) return;
    await persistRows(
      rows.filter((item) => item.key !== row.key),
      "Anggota keluarga dihapus.",
    );
  }

  async function claimHouse(event: FormEvent) {
    event.preventDefault();
    if (!claimId) return setClaimError("Pilih rumah Anda terlebih dahulu.");
    setClaiming(true);
    setClaimError(null);
    try {
      await actions.claimHousehold(claimId);
      push("success", "Pengajuan terkirim. Pengurus akan menyetujui rumah Anda.");
      setClaimId("");
    } catch (caught) {
      setClaimError(caught instanceof Error ? caught.message : "Gagal mengajukan rumah.");
    } finally {
      setClaiming(false);
    }
  }

  function openPassword() {
    setPasswordError(null);
    setPasswordOpen(true);
  }

  function closePassword() {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPasswordError(null);
    setPasswordOpen(false);
  }

  async function changePassword(event: FormEvent) {
    event.preventDefault();
    if (newPassword.length < 8) return setPasswordError("Kata sandi baru minimal 8 karakter.");
    if (newPassword !== confirmPassword) return setPasswordError("Konfirmasi kata sandi belum sama.");
    setSavingPassword(true);
    setPasswordError(null);
    try {
      await actions.changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordOpen(false);
      push("success", "Kata sandi diperbarui.");
    } catch (caught) {
      setPasswordError(caught instanceof Error ? caught.message : "Gagal mengubah kata sandi.");
    } finally {
      setSavingPassword(false);
    }
  }

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    setSavingProfile(true);
    setProfileError(null);
    try {
      await actions.updateProfile({
        name: profileName,
        email: profileEmail,
        phone: profilePhone,
      });
      push("success", "Data personal diperbarui.");
    } catch (caught) {
      setProfileError(caught instanceof Error ? caught.message : "Gagal menyimpan data personal.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function addPengurus(event: FormEvent) {
    event.preventDefault();
    setSavingAdmin(true);
    setAdminError(null);
    try {
      await actions.addAdmin({ name: adminName, email: adminEmail });
      setAdminName("");
      setAdminEmail("");
      push(
        "success",
        mode === "preview"
          ? "Pengurus ditambahkan ke daftar pengurus."
          : "Akun dengan email tersebut dipromosikan menjadi pengurus.",
      );
    } catch (caught) {
      setAdminError(caught instanceof Error ? caught.message : "Gagal menambah pengurus.");
    } finally {
      setSavingAdmin(false);
    }
  }

  return (
    <div className="stack">
      <section className="profile-hero">
        <div className="profile-identity">
          <Avatar name={user.name} size={64} />
          <div>
            <span className="hero-eyebrow">
              {isAdmin ? <ShieldCheck size={13} /> : <UserRound size={13} />}
              {isAdmin ? "Pengurus Cluster Camellia" : "Warga Cluster Camellia"}
            </span>
            <h2>{user.name}</h2>
            <p>{household?.address ?? (isAdmin ? "Pengurus" : "Belum memilih rumah")}</p>
            <ul className="profile-meta">
              <li>
                <Mail size={13} aria-hidden="true" />
                {user.email}
              </li>
              {user.phone ? (
                <li>
                  <Phone size={13} aria-hidden="true" />
                  {user.phone}
                </li>
              ) : null}
              <li>
                <CalendarDays size={13} aria-hidden="true" />
                Bergabung {formatDate(user.joinedAt)}
              </li>
            </ul>
          </div>
        </div>
        <div className="profile-hero-actions">
          <Button variant="secondary" size="sm" onClick={() => actions.signOut()}>
            <LogOut size={15} /> Keluar
          </Button>
        </div>
      </section>

      {!isAdmin ? (
        <div className="stack">
            {household ? (
              <>
              <Card>
                <CardHead
                  title="Anggota keluarga"
                  subtitle={`${rows.length} anggota terdata`}
                />
                <div className="card-body">
                  <div className="member-editor">
                    {rows.map((row, index) =>
                      editingKey === row.key ? (
                        <form
                          className="member-editor-row"
                          key={row.key}
                          onSubmit={(event) => {
                            event.preventDefault();
                            void saveMember(row);
                          }}
                        >
                          <div className="member-editor-head">
                            <span className="family-avatar" aria-hidden="true">
                              {row.name.trim().charAt(0).toUpperCase() || index + 1}
                            </span>
                            <Input
                              aria-label={`Nama anggota ${index + 1}`}
                              required
                              value={row.name}
                              placeholder="Nama lengkap"
                              onChange={(event) => updateRow(row.key, { name: event.target.value })}
                            />
                            <IconButton
                              label={`Hapus anggota ${index + 1}`}
                              disabled={rows.length <= 1 || savingFamily}
                              onClick={() => setRemoveTarget(row)}
                            >
                              <Trash2 size={14} />
                            </IconButton>
                          </div>
                          <div className="member-editor-fields">
                            <Field label="Lahir" htmlFor={`family-birth-${row.key}`}>
                              <Input
                                id={`family-birth-${row.key}`}
                                type="date"
                                required
                                max={new Date().toISOString().slice(0, 10)}
                                value={row.birthDate}
                                onChange={(event) =>
                                  updateRow(row.key, { birthDate: event.target.value })
                                }
                              />
                            </Field>
                            <Field label="Kelamin" htmlFor={`family-gender-${row.key}`}>
                              <Select
                                id={`family-gender-${row.key}`}
                                value={row.gender}
                                onChange={(event) =>
                                  updateRow(row.key, { gender: event.target.value as Gender })
                                }
                              >
                                <option value="L">Laki-laki</option>
                                <option value="P">Perempuan</option>
                              </Select>
                            </Field>
                            <Field label="Hubungan" htmlFor={`family-relation-${row.key}`}>
                              <Input
                                id={`family-relation-${row.key}`}
                                list="relation-list"
                                value={row.relation}
                                onChange={(event) =>
                                  updateRow(row.key, { relation: event.target.value })
                                }
                              />
                            </Field>
                          </div>
                          <div className="member-editor-actions">
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() => cancelEdit(row)}
                              disabled={savingFamily}
                            >
                              Batal
                            </Button>
                            <Button type="submit" size="sm" loading={savingFamily}>
                              <Check size={15} /> Simpan
                            </Button>
                          </div>
                        </form>
                      ) : (
                        <div className="member-editor-row member-read" key={row.key}>
                          <span className="family-avatar" aria-hidden="true">
                            {row.name.trim().charAt(0).toUpperCase() || index + 1}
                          </span>
                          <div className="member-read-text">
                            <strong>{row.name}</strong>
                            <span>
                              {row.birthDate
                                ? formatDate(row.birthDate)
                                : "Tanggal lahir belum diisi"}{" "}
                              · {row.gender === "L" ? "Laki-laki" : "Perempuan"} ·{" "}
                              {row.relation || "Anggota Keluarga"}
                            </span>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => startEdit(row)}
                            disabled={editingKey !== null}
                          >
                            <Pencil size={14} /> Ubah
                          </Button>
                        </div>
                      ),
                    )}
                  </div>
                  <button
                    type="button"
                    className="editor-add"
                    onClick={addRow}
                    disabled={editingKey !== null}
                  >
                    <Plus size={14} /> Tambah anggota
                  </button>
                  <datalist id="relation-list">
                    {["Kepala Keluarga", "Istri", "Suami", "Anak", "Orang Tua", "Famili"].map(
                      (relation) => (
                        <option key={relation} value={relation} />
                      ),
                    )}
                  </datalist>
                  {familyError ? (
                    <p className="form-error" role="alert">
                      {familyError}
                    </p>
                  ) : null}
                </div>
              </Card>

              <ConfirmDialog
                open={removeTarget !== null}
                title="Hapus anggota keluarga?"
                description={
                  removeTarget
                    ? `${removeTarget.name.trim() || "Anggota ini"} akan dihapus dari data rumah ${household.address}. Perubahan langsung tersimpan.`
                    : ""
                }
                confirmLabel="Hapus anggota"
                busy={savingFamily}
                onConfirm={() => {
                  if (removeTarget) void removeMember(removeTarget);
                }}
                onClose={() => setRemoveTarget(null)}
              />

              <Card>
                <CardHead
                  title="Kendaraan rumah"
                  subtitle="Berlaku untuk seluruh rumah, bukan per anggota."
                />
                <form className="card-body" onSubmit={saveVehicleList}>
                  {vehicleRows.length === 0 ? (
                    <p className="vehicle-empty">
                      Belum ada kendaraan tercatat. Tambahkan bila rumah memiliki motor atau
                      mobil.
                    </p>
                  ) : (
                    <div className="vehicle-editor">
                      {vehicleRows.map((row, index) => (
                        <div className="vehicle-editor-row" key={row.key}>
                          <Field label="Jenis" htmlFor={`vehicle-type-${row.key}`}>
                            <Select
                              id={`vehicle-type-${row.key}`}
                              value={row.type}
                              onChange={(event) =>
                                updateVehicleRow(row.key, { type: event.target.value })
                              }
                            >
                              {VEHICLE_TYPES.map((type) => (
                                <option key={type} value={type}>
                                  {type}
                                </option>
                              ))}
                            </Select>
                          </Field>
                          <Field label="Nomor plat" htmlFor={`vehicle-plate-${row.key}`}>
                            <Input
                              id={`vehicle-plate-${row.key}`}
                              placeholder="B 1234 XYZ"
                              value={row.plateNumber}
                              onChange={(event) =>
                                updateVehicleRow(row.key, { plateNumber: event.target.value })
                              }
                            />
                          </Field>
                          <IconButton
                            label={`Hapus kendaraan ${index + 1}`}
                            onClick={() => removeVehicleRow(row.key)}
                          >
                            <Trash2 size={14} />
                          </IconButton>
                        </div>
                      ))}
                    </div>
                  )}
                  <button type="button" className="editor-add" onClick={addVehicleRow}>
                    <Plus size={14} /> Tambah kendaraan
                  </button>
                  {vehicleError ? (
                    <p className="form-error" role="alert">
                      {vehicleError}
                    </p>
                  ) : null}
                  <div className="form-actions">
                    <Button type="submit" loading={savingVehicles}>
                      <Check size={16} /> Simpan kendaraan
                    </Button>
                  </div>
                </form>
              </Card>
              </>
            ) : (
              <>
                <Card>
                  <CardHead
                    title={pendingClaim ? "Menunggu persetujuan pengurus" : "Pilih rumah Anda"}
                    subtitle="Pengurus menyetujui tiap akun. Beberapa anggota keluarga boleh memakai rumah yang sama dengan akun masing-masing."
                  />
                  <div className="card-body">
                    {pendingClaim ? (
                      <EmptyState
                        icon={<Home size={22} />}
                        title={`Pengajuan ${pendingClaim.address} terkirim`}
                        description="Pengurus akan menyetujui. Setelah disetujui, Anda dapat mengisi data keluarga di halaman ini."
                      />
                    ) : (
                      <form className="form-grid" onSubmit={claimHouse}>
                        <Field
                          label="Rumah"
                          htmlFor="claim-house"
                          className="span-2"
                          hint="Rumah yang sudah dihuni tetap bisa dipilih bila Anda anggota keluarga di sana."
                        >
                          <Select
                            id="claim-house"
                            required
                            value={claimId}
                            onChange={(event) => setClaimId(event.target.value)}
                          >
                            <option value="">Pilih blok dan nomor rumah…</option>
                            {availableHouses.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.address}
                                {item.status === "belum_dihuni"
                                  ? " · kosong"
                                  : item.status === "menunggu"
                                    ? " · menunggu"
                                    : " · sudah dihuni"}
                              </option>
                            ))}
                          </Select>
                        </Field>
                        {claimError ? (
                          <p className="form-error span-2" role="alert">
                            {claimError}
                          </p>
                        ) : null}
                        <div className="form-actions span-2">
                          <Button type="submit" loading={claiming}>
                            <Home size={16} /> Ajukan rumah ini
                          </Button>
                        </div>
                      </form>
                    )}
                  </div>
                </Card>
                <Card>
                  <CardHead
                    title="Rumah belum terhubung"
                    subtitle="Hubungi pengurus bila rumah Anda belum terdaftar."
                  />
                  <div className="card-body">
                    <EmptyState
                      icon={<UsersRound size={22} />}
                      title="Data keluarga menunggu rumah"
                      description="Setelah pengurus menyetujui rumah, Anda dapat menambah anggota keluarga, kendaraan, dan nomor plat."
                    />
                  </div>
                </Card>
              </>
            )}

            <Card>
              <CardHead
                title={passwordOpen ? "Ubah kata sandi" : "Kata sandi"}
                subtitle="Gunakan minimal 8 karakter."
                action={
                  passwordOpen ? undefined : (
                    <Button variant="secondary" size="sm" onClick={openPassword}>
                      <KeyRound size={14} /> Ubah sandi
                    </Button>
                  )
                }
              />
              {passwordOpen ? (
              <form className="card-body form-grid" onSubmit={changePassword}>
                <Field label="Kata sandi saat ini" htmlFor="password-current" className="span-2">
                  <Input
                    id="password-current"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                  />
                </Field>
                <Field label="Kata sandi baru" htmlFor="password-new">
                  <Input
                    id="password-new"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                  />
                </Field>
                <Field label="Ulangi kata sandi baru" htmlFor="password-confirm">
                  <Input
                    id="password-confirm"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                  />
                </Field>
                {passwordError ? (
                  <p className="form-error span-2" role="alert">
                    {passwordError}
                  </p>
                ) : null}
                <div className="form-actions span-2">
                  <Button type="submit" loading={savingPassword}>
                    <KeyRound size={16} /> Simpan kata sandi
                  </Button>
                  <Button type="button" variant="secondary" onClick={closePassword}>
                    Batal
                  </Button>
                </div>
              </form>
              ) : null}
            </Card>

            {mode === "preview" ? (
              <PreviewRoleSwitch role={user.role} onPick={actions.signInAs} />
            ) : null}
        </div>
      ) : (
        <div className="profile-grid">
          <div className="stack">
            <Card>
              <CardHead
                title="Data personal pengurus"
                subtitle="Nama, email, dan nomor telepon yang tampil pada catatan kas."
              />
              <form className="card-body form-grid" onSubmit={saveProfile}>
                <Field label="Nama" htmlFor="profile-name">
                  <Input
                    id="profile-name"
                    required
                    value={profileName}
                    onChange={(event) => setProfileName(event.target.value)}
                  />
                </Field>
                <Field label="Email" htmlFor="profile-email">
                  <Input
                    id="profile-email"
                    type="email"
                    required
                    value={profileEmail}
                    onChange={(event) => setProfileEmail(event.target.value)}
                  />
                </Field>
                <Field label="Telepon (opsional)" htmlFor="profile-phone" className="span-2">
                  <Input
                    id="profile-phone"
                    type="tel"
                    value={profilePhone}
                    onChange={(event) => setProfilePhone(event.target.value)}
                  />
                </Field>
                {profileError ? (
                  <p className="form-error span-2" role="alert">
                    {profileError}
                  </p>
                ) : null}
                <div className="span-2">
                  <Button type="submit" loading={savingProfile}>
                    <Check size={16} /> Simpan data
                  </Button>
                </div>
              </form>
            </Card>

            <Card>
              <CardHead
                title={passwordOpen ? "Ubah kata sandi" : "Kata sandi"}
                subtitle="Gunakan minimal 8 karakter."
                action={
                  passwordOpen ? undefined : (
                    <Button variant="secondary" size="sm" onClick={openPassword}>
                      <KeyRound size={14} /> Ubah sandi
                    </Button>
                  )
                }
              />
              {passwordOpen ? (
              <form className="card-body form-grid" onSubmit={changePassword}>
                <Field label="Kata sandi saat ini" htmlFor="admin-password-current" className="span-2">
                  <Input
                    id="admin-password-current"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                  />
                </Field>
                <Field label="Kata sandi baru" htmlFor="admin-password-new">
                  <Input
                    id="admin-password-new"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                  />
                </Field>
                <Field label="Ulangi kata sandi baru" htmlFor="admin-password-confirm">
                  <Input
                    id="admin-password-confirm"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                  />
                </Field>
                {passwordError ? (
                  <p className="form-error span-2" role="alert">
                    {passwordError}
                  </p>
                ) : null}
                <div className="form-actions span-2">
                  <Button type="submit" loading={savingPassword}>
                    <KeyRound size={16} /> Simpan kata sandi
                  </Button>
                  <Button type="button" variant="secondary" onClick={closePassword}>
                    Batal
                  </Button>
                </div>
              </form>
              ) : null}
            </Card>

          </div>

          <div className="stack">
            <Card>
              <CardHead
                title="Tambah user pengurus"
                subtitle="Pengurus dapat memverifikasi iuran, setoran, dan mengelola konten."
              />
              <form className="card-body form-grid" onSubmit={addPengurus}>
                <Field label="Nama" htmlFor="admin-name" className="span-2">
                  <Input
                    id="admin-name"
                    required
                    value={adminName}
                    placeholder="Nama lengkap pengurus"
                    onChange={(event) => setAdminName(event.target.value)}
                  />
                </Field>
                <Field label="Email" htmlFor="admin-email" className="span-2">
                  <Input
                    id="admin-email"
                    type="email"
                    required
                    value={adminEmail}
                    placeholder="pengurus@camellian.id"
                    onChange={(event) => setAdminEmail(event.target.value)}
                  />
                </Field>
                {adminError ? (
                  <p className="form-error span-2" role="alert">
                    {adminError}
                  </p>
                ) : null}
                <div className="span-2">
                  <Button type="submit" loading={savingAdmin}>
                    <UserPlus size={16} /> Tambah pengurus
                  </Button>
                </div>
                <p className="card-note span-2">
                  {mode === "preview"
                    ? "Mode preview: akun pengurus baru langsung tampil pada daftar."
                    : "Akun harus sudah mendaftar di portal. Setelah ditambahkan, akun tersebut mendapat akses pengurus."}
                </p>
              </form>
            </Card>

            <Card>
              <CardHead
                title="Pengurus aktif"
                subtitle={`${admins.length} akun dengan akses pengurus`}
              />
              <div className="card-body">
                <ul className="admin-list">
                  {admins.map((admin) => (
                    <li key={admin.id}>
                      <Avatar name={admin.name} size={34} />
                      <span>
                        <strong>
                          {admin.name}
                          {admin.id === user.id ? " (Anda)" : ""}
                        </strong>
                        <small>{admin.email}</small>
                      </span>
                      <Badge tone="brand">
                        <ShieldCheck size={12} /> Pengurus
                      </Badge>
                    </li>
                  ))}
                </ul>
              </div>
            </Card>

            {mode === "preview" ? (
              <PreviewRoleSwitch role={user.role} onPick={actions.signInAs} />
            ) : null}
          </div>
        </div>
      )}

      {!isAdmin && household ? (
        <p className="footnote">
          <Pencil size={14} /> Perubahan data keluarga langsung tampil pada direktori warga
          setelah disimpan.
        </p>
      ) : null}
    </div>
  );
}
