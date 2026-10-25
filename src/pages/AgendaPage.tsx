import { useMemo, useState, type FormEvent } from "react";
import {
  CalendarDays,
  Check,
  Clock,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { usePortal } from "../app/portal";
import {
  Badge,
  Button,
  Card,
  DateTile,
  EmptyState,
  Field,
  IconButton,
  Input,
  Modal,
  Segmented,
  Select,
  Textarea,
} from "../components/ui";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { useToast } from "../components/ToastProvider";
import { canManage } from "../domain/access";
import { formatDateLong, todayISO } from "../domain/format";
import type { AgendaItem } from "../types";

const CATEGORIES = ["Lingkungan", "Kesehatan", "Keamanan", "Sosial", "Musyawarah", "Lainnya"];

interface AgendaForm {
  id?: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  description: string;
  category: string;
}

const emptyForm: AgendaForm = {
  title: "",
  date: todayISO(),
  startTime: "08:00",
  endTime: "10:00",
  location: "",
  description: "",
  category: "Lingkungan",
};

export function AgendaPage({ embedded = false }: { embedded?: boolean }) {
  const { user, agenda, actions } = usePortal();
  const { push } = useToast();
  const isAdmin = canManage(user?.role);

  const [tab, setTab] = useState<"mendatang" | "selesai">("mendatang");
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<AgendaForm>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AgendaItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const today = todayISO();
  const upcoming = useMemo(
    () =>
      agenda
        .filter((item) => item.date >= today)
        .sort((a, b) => (a.date < b.date ? -1 : 1)),
    [agenda, today],
  );
  const past = useMemo(
    () =>
      agenda
        .filter((item) => item.date < today)
        .sort((a, b) => (a.date < b.date ? 1 : -1)),
    [agenda, today],
  );

  const visible = tab === "mendatang" ? upcoming : past;

  function openCreate() {
    setForm({ ...emptyForm, date: todayISO() });
    setError(null);
    setFormOpen(true);
  }

  function openEdit(item: AgendaItem) {
    setForm({
      id: item.id,
      title: item.title,
      date: item.date,
      startTime: item.startTime,
      endTime: item.endTime,
      location: item.location,
      description: item.description,
      category: item.category,
    });
    setError(null);
    setFormOpen(true);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!form.title.trim()) return setError("Nama kegiatan wajib diisi.");
    if (!form.location.trim()) return setError("Lokasi wajib diisi.");
    if (!form.description.trim()) return setError("Deskripsi kegiatan wajib diisi.");
    if (form.endTime <= form.startTime) {
      return setError("Waktu selesai harus setelah waktu mulai.");
    }
    setSaving(true);
    setError(null);
    try {
      await actions.saveAgenda({
        id: form.id,
        title: form.title.trim(),
        date: form.date,
        startTime: form.startTime,
        endTime: form.endTime,
        location: form.location.trim(),
        description: form.description.trim(),
        category: form.category,
      });
      push("success", form.id ? "Agenda diperbarui." : "Agenda baru dijadwalkan.");
      setFormOpen(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal menyimpan agenda.");
    } finally {
      setSaving(false);
    }
  }

  async function setRsvp(item: AgendaItem, attending: boolean) {
    setBusyId(item.id);
    try {
      const existing = item.rsvps.find((rsvp) => rsvp.userId === user?.id);
      await actions.setRsvp(item.id, attending, existing?.guestCount ?? 0);
      push(
        "success",
        attending ? "Kehadiran Anda tercatat." : "Anda ditandai tidak bisa hadir.",
      );
    } catch (caught) {
      push("error", caught instanceof Error ? caught.message : "Gagal menyimpan kehadiran.");
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await actions.deleteAgenda(deleteTarget.id);
      push("success", "Agenda dihapus.");
      setDeleteTarget(null);
    } catch (caught) {
      push("error", caught instanceof Error ? caught.message : "Gagal menghapus agenda.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="stack">
      {embedded ? null : (
        <div className="page-head">
          <div>
            <h2 className="page-title">Agenda warga</h2>
            <p className="page-desc">
              Jadwal kegiatan cluster dan konfirmasi kehadiran. RSVP membantu panitia menyiapkan
              konsumsi dan alat tanpa berlebihan.
            </p>
          </div>
          {isAdmin ? (
            <Button onClick={openCreate}>
              <Plus size={16} /> Jadwalkan agenda
            </Button>
          ) : null}
        </div>
      )}

      {embedded ? (
        <div className="hub-section-head">
          <div>
            <h3>Agenda kegiatan</h3>
            <p>Konfirmasi kehadiran agar panitia menyiapkan kebutuhan dengan tepat.</p>
          </div>
          {isAdmin ? (
            <Button onClick={openCreate}>
              <Plus size={16} /> Jadwalkan agenda
            </Button>
          ) : null}
        </div>
      ) : null}

      <div className="agenda-switch">
        <Segmented
          label="Kelompok agenda"
          value={tab}
          onChange={setTab}
          options={[
            { value: "mendatang", label: "Mendatang", count: upcoming.length },
            { value: "selesai", label: "Sudah lewat", count: past.length },
          ]}
        />
      </div>

      {visible.length === 0 ? (
        <Card>
          <EmptyState
            icon={<CalendarDays size={24} />}
            title={tab === "mendatang" ? "Belum ada agenda mendatang" : "Belum ada agenda lampau"}
            description={
              tab === "mendatang"
                ? "Pengurus belum menjadwalkan kegiatan baru."
                : "Kegiatan yang telah selesai akan tercatat di sini."
            }
            action={
              isAdmin && tab === "mendatang" ? (
                <Button size="sm" onClick={openCreate}>
                  <Plus size={15} /> Jadwalkan agenda
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="agenda-list">
          {visible.map((item) => {
            const myRsvp = item.rsvps.find((rsvp) => rsvp.userId === user?.id);
            const attending = item.rsvps.filter((rsvp) => rsvp.attending);
            const guests = attending.reduce((sum, rsvp) => sum + rsvp.guestCount, 0);
            const notAttending = item.rsvps.filter((rsvp) => !rsvp.attending);
            return (
              <article className="agenda-card" key={item.id}>
                <div className="agenda-date">
                  <DateTile date={item.date} tone={tab === "selesai" ? "muted" : "brand"} />
                  <span className="agenda-time">{item.startTime}</span>
                </div>
                <div className="agenda-main">
                  <div className="agenda-top">
                    <Badge tone={tab === "mendatang" ? "brand" : "neutral"}>
                      {item.category}
                    </Badge>
                    {myRsvp?.attending ? (
                      <Badge tone="success">
                        <Check size={12} /> Anda hadir
                      </Badge>
                    ) : null}
                  </div>
                  <h3>{item.title}</h3>
                  <p className="agenda-desc">{item.description}</p>
                  <div className="agenda-meta">
                    <span>
                      <Clock size={14} /> {item.startTime}–{item.endTime}
                    </span>
                    <span>
                      <MapPin size={14} /> {item.location}
                    </span>
                    <span>
                      <CalendarDays size={14} /> {formatDateLong(item.date)}
                    </span>
                  </div>
                  <div className="agenda-rsvp">
                    <div className="rsvp-count">
                      <Users size={15} />
                      <span>
                        <strong>{attending.length}</strong> warga hadir
                        {guests > 0 ? ` · ${guests} pendamping` : ""}
                        {notAttending.length > 0 ? ` · ${notAttending.length} berhalangan` : ""}
                      </span>
                    </div>
                    <div className="rsvp-actions">
                      <Button
                        size="sm"
                        variant={myRsvp?.attending ? "primary" : "secondary"}
                        loading={busyId === item.id}
                        onClick={() => setRsvp(item, true)}
                      >
                        <Check size={15} /> Hadir
                      </Button>
                      <Button
                        size="sm"
                        variant={myRsvp && !myRsvp.attending ? "danger" : "secondary"}
                        disabled={busyId === item.id}
                        onClick={() => setRsvp(item, false)}
                      >
                        <X size={15} /> Tidak bisa
                      </Button>
                      {isAdmin ? (
                        <>
                          <IconButton label={`Ubah agenda ${item.title}`} onClick={() => openEdit(item)}>
                            <Pencil size={15} />
                          </IconButton>
                          <IconButton
                            label={`Hapus agenda ${item.title}`}
                            onClick={() => setDeleteTarget(item)}
                          >
                            <Trash2 size={15} />
                          </IconButton>
                        </>
                      ) : null}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={form.id ? "Ubah agenda" : "Jadwalkan agenda"}
        description="Agenda tampil pada beranda warga dan dapat dikonfirmasi kehadirannya."
        wide
        footer={
          <>
            <Button variant="secondary" onClick={() => setFormOpen(false)} disabled={saving}>
              Batal
            </Button>
            <Button type="submit" form="agenda-form" loading={saving}>
              {form.id ? "Simpan perubahan" : "Simpan agenda"}
            </Button>
          </>
        }
      >
        <form id="agenda-form" className="form-grid" onSubmit={submit}>
          <Field label="Nama kegiatan" htmlFor="agenda-title" className="span-2">
            <Input
              id="agenda-title"
              required
              placeholder="Contoh: Kerja bakti & pemilahan sampah"
              value={form.title}
              onChange={(event) =>
                setForm((current) => ({ ...current, title: event.target.value }))
              }
            />
          </Field>
          <Field label="Tanggal" htmlFor="agenda-date">
            <Input
              id="agenda-date"
              type="date"
              required
              value={form.date}
              onChange={(event) =>
                setForm((current) => ({ ...current, date: event.target.value }))
              }
            />
          </Field>
          <Field label="Kategori" htmlFor="agenda-category">
            <Select
              id="agenda-category"
              value={form.category}
              onChange={(event) =>
                setForm((current) => ({ ...current, category: event.target.value }))
              }
            >
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Mulai" htmlFor="agenda-start">
            <Input
              id="agenda-start"
              type="time"
              required
              value={form.startTime}
              onChange={(event) =>
                setForm((current) => ({ ...current, startTime: event.target.value }))
              }
            />
          </Field>
          <Field label="Selesai" htmlFor="agenda-end">
            <Input
              id="agenda-end"
              type="time"
              required
              value={form.endTime}
              onChange={(event) =>
                setForm((current) => ({ ...current, endTime: event.target.value }))
              }
            />
          </Field>
          <Field label="Lokasi" htmlFor="agenda-location" className="span-2">
            <Input
              id="agenda-location"
              required
              placeholder="Contoh: Balai Cluster Camellia"
              value={form.location}
              onChange={(event) =>
                setForm((current) => ({ ...current, location: event.target.value }))
              }
            />
          </Field>
          <Field label="Deskripsi" htmlFor="agenda-description" className="span-2">
            <Textarea
              id="agenda-description"
              required
              rows={4}
              placeholder="Apa yang dikerjakan, apa yang perlu dibawa warga."
              value={form.description}
              onChange={(event) =>
                setForm((current) => ({ ...current, description: event.target.value }))
              }
            />
          </Field>
          {error ? (
            <p className="form-error span-2" role="alert">
              {error}
            </p>
          ) : null}
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Hapus agenda?"
        description={`"${deleteTarget?.title ?? ""}" beserta daftar kehadirannya akan dihapus.`}
        busy={deleting}
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
