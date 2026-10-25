import { useMemo, useState, type FormEvent } from "react";
import {
  Baby,
  Cake,
  Check,
  ChevronDown,
  Home,
  Mars,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserRound,
  UsersRound,
  Venus,
  X,
} from "lucide-react";
import { usePortal } from "../app/portal";
import {
  Badge,
  Button,
  Card,
  CardHead,
  EmptyState,
  Field,
  IconButton,
  Input,
  Modal,
  Progress,
} from "../components/ui";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { useToast } from "../components/ToastProvider";
import { canManage } from "../domain/access";
import {
  ageGroupOf,
  ageOn,
  headNameOf,
  householdClaimRequests,
  householdMembers,
  householdVehicles,
  householdsStats,
  searchHouseholds,
  sortHouseholds,
  upcomingBirthdays,
} from "../domain/households";
import { formatDate, formatNumber } from "../domain/format";
import type { AccountRow, Household } from "../types";

interface HouseholdForm {
  id?: string;
  block: string;
  number: string;
}

function groupTone(group: "anak" | "dewasa" | "lansia"): "brand" | "success" | "warning" {
  if (group === "anak") return "brand";
  if (group === "lansia") return "warning";
  return "success";
}

export function WargaPage() {
  const { user, accounts, households, settings, kas, actions } = usePortal();
  const { push } = useToast();
  const isAdmin = canManage(user?.role);
  const [query, setQuery] = useState("");
  const [openBlock, setOpenBlock] = useState<string | null>(null);
  const [openHouse, setOpenHouse] = useState<string | null>(null);
  const [statsOpen, setStatsOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<HouseholdForm>({ block: settings.blocks[0] ?? "A", number: "" });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Household | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [birthdayPanel, setBirthdayPanel] = useState(false);
  const [busyClaim, setBusyClaim] = useState<string | null>(null);
  const [promoting, setPromoting] = useState<string | null>(null);
  const [emptyOpen, setEmptyOpen] = useState(false);

  const stats = useMemo(() => householdsStats(households), [households]);
  const blocks = useMemo(() => {
    const known = new Set([...settings.blocks, ...households.map((item) => item.block)]);
    return [...known].sort((a, b) => a.localeCompare(b, "id", { numeric: true }));
  }, [settings.blocks, households]);
  const matched = useMemo(() => searchHouseholds(households, query), [households, query]);
  const searching = query.trim().length > 0;
  const birthdays = useMemo(() => upcomingBirthdays(households, 7), [households]);
  const claims = householdClaimRequests(households);
  const wargaAccounts = useMemo(
    () => accounts.filter((account) => account.role === "warga"),
    [accounts],
  );
  const pendingKas = kas.filter((tx) => tx.status === "menunggu").length;

  function openCreate(block?: string) {
    setForm({ block: block ?? blocks[0] ?? "A", number: "" });
    setError(null);
    setFormOpen(true);
  }

  function openEdit(household: Household) {
    setForm({ id: household.id, block: household.block, number: household.number });
    setError(null);
    setFormOpen(true);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!form.block.trim()) return setError("Blok wajib dipilih.");
    if (!form.number.trim()) return setError("Nomor rumah wajib diisi.");
    setSaving(true);
    setError(null);
    try {
      await actions.saveHousehold({ id: form.id, block: form.block, number: form.number });
      push("success", form.id ? "Data rumah diperbarui." : "Rumah baru ditambahkan.");
      setFormOpen(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal menyimpan rumah.");
    } finally {
      setSaving(false);
    }
  }

  async function promoteAccount(account: AccountRow) {
    setPromoting(account.id);
    try {
      await actions.addAdmin({ name: account.name, email: account.email });
      push("success", `${account.name} sekarang pengurus.`);
    } catch (caught) {
      push("error", caught instanceof Error ? caught.message : "Gagal menjadikan pengurus.");
    } finally {
      setPromoting(null);
    }
  }

  async function reviewClaim(householdId: string, userId: string, approve: boolean) {
    const key = `${householdId}:${userId}`;
    setBusyClaim(key);
    try {
      await actions.reviewClaim(householdId, userId, approve);
      push("success", approve ? "Akun disetujui untuk rumah ini." : "Pengajuan akun ditolak.");
    } catch (caught) {
      push("error", caught instanceof Error ? caught.message : "Gagal memproses pengajuan.");
    } finally {
      setBusyClaim(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await actions.deleteHousehold(deleteTarget.id);
      push("success", "Rumah dihapus dari direktori.");
      setDeleteTarget(null);
    } catch (caught) {
      push("error", caught instanceof Error ? caught.message : "Gagal menghapus rumah.");
    } finally {
      setDeleting(false);
    }
  }

  const ageBars = [
    { label: "Anak (<18)", value: stats.children, tone: "brand" as const },
    { label: "Dewasa (18–59)", value: stats.adults, tone: "success" as const },
    { label: "Lansia (60+)", value: stats.seniors, tone: "warning" as const },
  ];

  const blockGroups = blocks.map((block) => ({
    block,
    houses: sortHouseholds(matched.filter((household) => household.block === block)),
  }));
  const visibleBlocks = searching
    ? blockGroups.filter((entry) => entry.houses.length > 0)
    : blockGroups;
  // Blocks that actually hold neighbours come first, so the directory never
  // opens on a wall of empty blocks. Empty blocks fold into one row below and
  // stay reachable, instead of taking one row each.
  const populatedBlocks = [...visibleBlocks]
    .filter((entry) => entry.houses.length > 0)
    .sort(
      (a, b) =>
        b.houses.length - a.houses.length ||
        a.block.localeCompare(b.block, "id", { numeric: true }),
    );
  const emptyBlocks = visibleBlocks.filter((entry) => entry.houses.length === 0);
  const noHousesYet = households.length === 0 && !searching;

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h2 className="page-title">Direktori Cluster Camellia</h2>
          <p className="page-desc">
            Pilih blok untuk melihat rumah dan warganya. Data keluarga dikelola warga di Profil.
          </p>
        </div>
        <div className="page-head-actions">
          <Button variant="secondary" onClick={() => setStatsOpen(true)}>
            <UsersRound size={16} /> Statistik
          </Button>
          <Button variant="secondary" onClick={() => setBirthdayPanel(true)}>
            <Cake size={16} /> Ulang tahun
          </Button>
          {isAdmin ? (
            <Button onClick={() => openCreate()}>
              <Plus size={16} /> Tambah rumah
            </Button>
          ) : null}
        </div>
      </div>

      <div className="dir-summary" role="group" aria-label="Ringkasan direktori">
        <span>
          <strong>{formatNumber(stats.households)}</strong> rumah
        </span>
        <span>
          <strong>{formatNumber(stats.members)}</strong> warga
        </span>
        <span>
          <strong>{formatNumber(blocks.length)}</strong> blok
        </span>
        <span>
          <strong>{formatNumber(households.filter((item) => item.status === "belum_dihuni").length)}</strong>{" "}
          rumah kosong
        </span>
      </div>

      {isAdmin ? (
        <Card className="claim-card">
          <CardHead
            title="Akun terdaftar"
            subtitle="Jadikan warga yang sudah mendaftar sebagai pengurus. Warga tetap mendaftar sendiri lebih dulu, lalu memilih rumah."
          />
          <div className="card-body">
            {wargaAccounts.length === 0 ? (
              <EmptyState
                icon={<UsersRound size={22} />}
                title="Belum ada akun warga"
                description="Akun muncul di sini setelah warga mendaftar lewat halaman masuk."
              />
            ) : (
              <ul className="account-list">
                {wargaAccounts.map((account) => (
                  <li key={account.id}>
                    <span className="account-identity">
                      <strong>{account.username || account.name}</strong>
                      <small>
                        {account.email} · {account.unit}
                      </small>
                    </span>
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={promoting === account.id}
                      onClick={() => void promoteAccount(account)}
                    >
                      <ShieldCheck size={14} /> Jadikan pengurus
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      ) : null}

      {isAdmin ? (
        <Card className="claim-card">
          <CardHead
            title="Pengajuan rumah warga"
            subtitle={
              claims.length > 0
                ? `${formatNumber(claims.length)} akun menunggu persetujuan pengurus`
                : "Tidak ada pengajuan baru"
            }
            action={
              <Badge tone={claims.length > 0 ? "warning" : "success"}>
                {formatNumber(claims.length)} menunggu
              </Badge>
            }
          />
          <div className="card-body flush">
            {claims.length === 0 ? (
              <EmptyState
                icon={<ShieldCheck size={22} />}
                title="Semua pengajuan selesai"
                description="Saat warga memilih rumah, pengajuannya muncul di sini untuk disetujui."
              />
            ) : (
              <ul className="claim-list">
                {claims.map((item) => {
                  const key = `${item.householdId}:${item.userId}`;
                  return (
                    <li key={key}>
                      <span className="claim-icon">
                        <Home size={17} />
                      </span>
                      <span className="claim-text">
                        <strong>{item.name}</strong>
                        <small>
                          memilih {item.address} · diajukan{" "}
                          {formatDate(new Date(item.createdAt).toISOString().slice(0, 10))}
                        </small>
                      </span>
                      <span className="claim-actions">
                        <Button
                          size="sm"
                          loading={busyClaim === key}
                          onClick={() => reviewClaim(item.householdId, item.userId, true)}
                        >
                          <Check size={15} /> Setujui
                        </Button>
                        <IconButton
                          label={`Tolak pengajuan ${item.name}`}
                          className="reject"
                          disabled={busyClaim === key}
                          onClick={() => reviewClaim(item.householdId, item.userId, false)}
                        >
                          <X size={15} />
                        </IconButton>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Card>
      ) : null}

      {isAdmin && pendingKas > 0 ? (
        <Card className="inline-note-card">
          <div className="card-body inline-note">
            <ShieldCheck size={18} />
            <p>
              <strong>{pendingKas} pembayaran iuran</strong> menunggu verifikasi di Kas & Limbah →
              Kas warga.
            </p>
          </div>
        </Card>
      ) : null}

      <Card>
        <div className="toolbar">
          <div className="toolbar-search">
            <Search size={16} aria-hidden="true" />
            <Input
              type="search"
              placeholder="Cari rumah, nama anggota, atau plat"
              aria-label="Cari warga"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <span className="toolbar-note">
            {searching
              ? `${formatNumber(matched.length)} rumah ditemukan`
              : noHousesYet
                ? "Belum ada rumah terdaftar"
                : `${formatNumber(blocks.length)} blok · klik blok untuk membuka`}
          </span>
        </div>
      </Card>

      {noHousesYet ? (
        <Card>
          <EmptyState
            icon={<Home size={24} />}
            title="Belum ada rumah di direktori"
            description={
              isAdmin
                ? "Direktori cluster masih kosong. Tambahkan rumah pertama beserta blok dan nomornya; warga lalu memilih rumahnya lewat Profil."
                : "Pengurus belum mendaftarkan rumah. Minta pengurus menambahkan rumah Anda, lalu tautkan lewat Profil."
            }
            action={
              isAdmin ? (
                <Button size="sm" onClick={() => openCreate()}>
                  <Plus size={15} /> Tambah rumah pertama
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : visibleBlocks.length === 0 ? (
        <Card>
          <EmptyState
            icon={<UsersRound size={24} />}
            title="Rumah tidak ditemukan"
            description="Coba kata kunci lain atau periksa blok yang aktif di Setelan."
            action={
              isAdmin ? (
                <Button size="sm" onClick={() => openCreate()}>
                  <Plus size={15} /> Tambah rumah
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="block-list">
          {populatedBlocks.map(({ block, houses }) => {
            const isOpen = searching || openBlock === block;
            const members = houses.reduce((sum, house) => sum + house.members.length, 0);
            return (
              <section key={block} className={`block-card ${isOpen ? "is-open" : ""}`.trim()}>
                <button
                  type="button"
                  className="block-head"
                  aria-expanded={isOpen}
                  onClick={() => setOpenBlock(isOpen && !searching ? null : block)}
                >
                  <span className="block-letter">{block}</span>
                  <span className="block-title">
                    <strong>Blok {block}</strong>
                    <small>
                      {formatNumber(houses.length)} rumah · {formatNumber(members)} warga
                    </small>
                  </span>
                  <ChevronDown size={18} className="block-chevron" />
                </button>

                {isOpen ? (
                  <div className="block-body">
                    {houses.length === 0 ? (
                      <p className="block-empty">Belum ada rumah terdaftar di blok ini.</p>
                    ) : (
                      <ul className="house-list">
                        {houses.map((household) => {
                          const houseMembers = householdMembers(household);
                          const houseVehicles = householdVehicles(household);
                          const mine = household.id === user?.householdId;
                          const head = headNameOf(household);
                          const expanded = openHouse === household.id;
                          return (
                            <li
                              key={household.id}
                              className={`house-row ${expanded ? "is-open" : ""}`.trim()}
                            >
                              <button
                                type="button"
                                className="house-row-head"
                                aria-expanded={expanded}
                                onClick={() => setOpenHouse(expanded ? null : household.id)}
                              >
                                <span className="house-address">{household.address}</span>
                                <span className="house-owner">
                                  <UserRound size={13} />
                                  {head ||
                                    (household.status === "menunggu"
                                      ? "Menunggu persetujuan"
                                      : "Belum dihuni")}
                                </span>
                                <span className="house-count">{formatNumber(houseMembers.length)} anggota</span>
                                {mine ? <Badge tone="brand">Rumah Anda</Badge> : null}
                                {!mine && household.status === "belum_dihuni" ? (
                                  <Badge tone="neutral">Kosong</Badge>
                                ) : null}
                                <ChevronDown size={16} className="house-chevron" />
                              </button>

                              {expanded ? (
                                <div className="house-row-body">
                                  {houseVehicles.length > 0 ? (
                                    <p className="house-vehicles">
                                      <span>Kendaraan rumah</span>
                                      {houseVehicles
                                        .map(
                                          (vehicle) =>
                                            `${vehicle.type}${
                                              vehicle.plateNumber ? ` ${vehicle.plateNumber}` : ""
                                            }`,
                                        )
                                        .join(" · ")}
                                    </p>
                                  ) : null}
                                  {houseMembers.length === 0 ? (
                                    <p className="household-empty">
                                      {household.status === "menunggu" && household.claimedByName
                                        ? `${household.claimedByName} menunggu persetujuan pengurus.`
                                        : "Belum ada data keluarga. Warga mengisinya melalui Profil."}
                                    </p>
                                  ) : (
                                    <ul className="member-list">
                                      {houseMembers.map((member) => {
                                        const age = ageOn(member.birthDate);
                                        const group = ageGroupOf(member.birthDate);
                                        return (
                                          <li key={member.id}>
                                            <span
                                              className={`member-avatar member-${member.gender.toLowerCase()}`}
                                            >
                                              {member.name.charAt(0)}
                                            </span>
                                            <span className="member-text">
                                              <strong>{member.name}</strong>
                                              <small>
                                                {member.relation} · {formatDate(member.birthDate)}
                                              </small>
                                            </span>
                                            <span className="member-age">
                                              <strong>{age} th</strong>
                                              <Badge tone={groupTone(group)}>
                                                {group === "anak"
                                                  ? "Anak"
                                                  : group === "lansia"
                                                    ? "Lansia"
                                                    : "Dewasa"}
                                              </Badge>
                                            </span>
                                          </li>
                                        );
                                      })}
                                    </ul>
                                  )}

                                  {isAdmin ? (
                                    <div className="house-row-actions">
                                      <Button
                                        variant="secondary"
                                        size="sm"
                                        onClick={() => openEdit(household)}
                                      >
                                        <Pencil size={14} /> Ubah blok/nomor
                                      </Button>
                                      <IconButton
                                        label={`Hapus rumah ${household.address}`}
                                        onClick={() => setDeleteTarget(household)}
                                      >
                                        <Trash2 size={15} />
                                      </IconButton>
                                    </div>
                                  ) : null}
                                </div>
                              ) : null}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                ) : null}
              </section>
            );
          })}

          {emptyBlocks.length > 0 ? (
            <section
              className={`block-card block-card-empty ${emptyOpen ? "is-open" : ""}`.trim()}
            >
              <button
                type="button"
                className="block-head"
                aria-expanded={emptyOpen}
                onClick={() => setEmptyOpen((open) => !open)}
              >
                <span className="block-letter block-letter-empty" aria-hidden="true">
                  <Home size={15} />
                </span>
                <span className="block-title">
                  <strong>
                    {formatNumber(emptyBlocks.length)} blok belum berpenghuni
                  </strong>
                  <small>Blok {emptyBlocks.map((entry) => entry.block).join(", ")}</small>
                </span>
                <ChevronDown size={18} className="block-chevron" />
              </button>

              {emptyOpen ? (
                <div className="block-body">
                  <ul className="empty-block-list">
                    {emptyBlocks.map(({ block }) => (
                      <li key={block}>
                        <span>
                          <strong>Blok {block}</strong>
                          <small>Belum ada rumah terdaftar.</small>
                        </span>
                        {isAdmin ? (
                          <Button variant="secondary" size="sm" onClick={() => openCreate(block)}>
                            <Plus size={14} /> Tambah rumah
                          </Button>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </section>
          ) : null}
        </div>
      )}

      <Modal
        open={statsOpen}
        onClose={() => setStatsOpen(false)}
        title="Statistik kependudukan"
        description="Ringkasan rumah, warga, dan komposisi usia Cluster Camellia."
        wide
      >
        <div className="stat-row stat-row-compact">
          <article className="stat-card">
            <span className="stat-icon">
              <Home size={18} />
            </span>
            <p className="stat-label">Rumah terdata</p>
            <p className="stat-value">{formatNumber(stats.households)}</p>
          </article>
          <article className="stat-card">
            <span className="stat-icon stat-icon-in">
              <UsersRound size={18} />
            </span>
            <p className="stat-label">Total warga</p>
            <p className="stat-value">{formatNumber(stats.members)}</p>
            <p className="stat-foot">
              {formatNumber(stats.male)} laki-laki · {formatNumber(stats.female)} perempuan
            </p>
          </article>
          <article className="stat-card">
            <span className="stat-icon stat-icon-amber">
              <Baby size={18} />
            </span>
            <p className="stat-label">Anak & lansia</p>
            <p className="stat-value">
              {formatNumber(stats.children)} <small className="stat-unit">anak</small>
            </p>
            <p className="stat-foot">{formatNumber(stats.seniors)} lansia</p>
          </article>
          <article className="stat-card">
            <span className="stat-icon stat-icon-leaf">
              <Mars size={18} />
            </span>
            <p className="stat-label">Rasio L : P</p>
            <p className="stat-value">
              {stats.female > 0 ? formatNumber(stats.male / stats.female, 2) : "—"}
            </p>
          </article>
        </div>
        <div className="demography-bars stat-modal-bars">
          {ageBars.map((bar) => (
            <div key={bar.label} className="demography-row">
              <div className="demography-label">
                <span>{bar.label}</span>
                <strong>{formatNumber(bar.value)} warga</strong>
              </div>
              <Progress
                value={stats.members > 0 ? bar.value / stats.members : 0}
                tone={bar.tone}
                label={bar.label}
              />
            </div>
          ))}
          <p className="card-note">
            <Venus size={13} /> {formatNumber(stats.female)} perempuan · <Mars size={13} />{" "}
            {formatNumber(stats.male)} laki-laki. Anak &lt;18, dewasa 18–59, lansia 60+.
          </p>
        </div>
      </Modal>

      <Modal
        open={birthdayPanel}
        onClose={() => setBirthdayPanel(false)}
        title="Ulang tahun pekan ini"
        description="Ucapan tampil otomatis di beranda warga pada hari ulang tahunnya."
      >
        {birthdays.length === 0 ? (
          <EmptyState
            icon={<Cake size={22} />}
            title="Tidak ada ulang tahun pekan ini"
            description="Ucapan otomatis tetap muncul saat hari ulang tahun tiba."
          />
        ) : (
          <ul className="birthday-list">
            {birthdays.map((moment) => (
              <li key={moment.member.id}>
                <span className="birthday-icon">
                  <Cake size={16} />
                </span>
                <span className="birthday-text">
                  <strong>{moment.member.name}</strong>
                  <small>
                    {moment.household.address} · {moment.member.relation}
                  </small>
                </span>
                <span className="birthday-when">
                  <strong>
                    {moment.daysUntil === 0 ? "Hari ini" : `${moment.daysUntil} hari lagi`}
                  </strong>
                  <small>ke-{moment.age}</small>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Modal>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={form.id ? "Ubah rumah" : "Tambah rumah baru"}
        description="Pengurus hanya mendaftarkan blok dan nomor. Data keluarga diisi warga setelah pengajuan disetujui."
        footer={
          <>
            <Button variant="secondary" onClick={() => setFormOpen(false)} disabled={saving}>
              Batal
            </Button>
            <Button type="submit" form="household-form" loading={saving}>
              {form.id ? "Simpan perubahan" : "Simpan rumah"}
            </Button>
          </>
        }
      >
        <form id="household-form" className="form-grid" onSubmit={submit}>
          <Field label="Blok" htmlFor="household-block">
            <select
              id="household-block"
              className="input select"
              value={form.block}
              onChange={(event) => setForm((current) => ({ ...current, block: event.target.value }))}
            >
              {blocks.map((item) => (
                <option key={item} value={item}>
                  Blok {item}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Nomor rumah" htmlFor="household-number">
            <Input
              id="household-number"
              required
              placeholder="Contoh: 05"
              value={form.number}
              onChange={(event) =>
                setForm((current) => ({ ...current, number: event.target.value }))
              }
            />
          </Field>
          <p className="form-preview span-2">
            Alamat tersimpan:{" "}
            <strong>
              Blok {form.block} No. {form.number || "…"}
            </strong>
          </p>
          {error ? (
            <p className="form-error span-2" role="alert">
              {error}
            </p>
          ) : null}
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Hapus rumah dari direktori?"
        description={`Data rumah ${deleteTarget?.address ?? ""} akan dihapus. Riwayat setoran yang sudah tercatat tetap tersimpan.`}
        busy={deleting}
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
