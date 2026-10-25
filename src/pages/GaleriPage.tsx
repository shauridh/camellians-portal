import { useMemo, useState, type FormEvent } from "react";
import {
  Camera,
  Images,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { usePortal } from "../app/portal";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  IconButton,
  Input,
  Modal,
  Select,
  Textarea,
} from "../components/ui";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { useToast } from "../components/ToastProvider";
import { canManage } from "../domain/access";
import { formatDate, formatDateLong, todayISO } from "../domain/format";
import type { GalleryItem } from "../types";

const COVER_TONES: Record<string, string> = {
  teal: "Kegiatan lingkungan",
  amber: "Kegiatan sosial",
  indigo: "Musyawarah warga",
  rose: "Kegiatan kesehatan",
  slate: "Dokumentasi cluster",
};

interface GalleryForm {
  id?: string;
  title: string;
  date: string;
  category: string;
  description: string;
  imageUrl: string;
}

const emptyForm: GalleryForm = {
  title: "",
  date: todayISO(),
  category: "Lingkungan",
  description: "",
  imageUrl: "",
};

export function GaleriPage({ embedded = false }: { embedded?: boolean }) {
  const { user, gallery, actions } = usePortal();
  const { push } = useToast();
  const isAdmin = canManage(user?.role);

  const [category, setCategory] = useState("Semua");
  const [viewing, setViewing] = useState<GalleryItem | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<GalleryForm>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<GalleryItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const categories = useMemo(
    () => ["Semua", ...new Set(gallery.map((item) => item.category))],
    [gallery],
  );
  const items = useMemo(
    () =>
      [...gallery]
        .filter((item) => category === "Semua" || item.category === category)
        .sort((a, b) => (a.date < b.date ? 1 : -1)),
    [gallery, category],
  );

  function openCreate() {
    setForm(emptyForm);
    setError(null);
    setFormOpen(true);
  }

  function openEdit(item: GalleryItem) {
    setForm({
      id: item.id,
      title: item.title,
      date: item.date,
      category: item.category,
      description: item.description,
      imageUrl: item.imageUrl ?? "",
    });
    setError(null);
    setFormOpen(true);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!form.title.trim()) return setError("Judul album wajib diisi.");
    if (!form.category.trim()) return setError("Kategori wajib diisi.");
    if (!form.description.trim()) return setError("Deskripsi kegiatan wajib diisi.");
    if (form.imageUrl.trim() && !/^https?:\/\//i.test(form.imageUrl.trim())) {
      return setError("Tautan foto harus diawali http:// atau https://.");
    }
    setSaving(true);
    setError(null);
    try {
      await actions.saveGallery({
        id: form.id,
        title: form.title.trim(),
        date: form.date,
        category: form.category.trim(),
        description: form.description.trim(),
        imageUrl: form.imageUrl.trim() || undefined,
      });
      push("success", form.id ? "Album diperbarui." : "Album kegiatan ditambahkan.");
      setFormOpen(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal menyimpan album.");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await actions.deleteGallery(deleteTarget.id);
      push("success", "Album dihapus.");
      setDeleteTarget(null);
    } catch (caught) {
      push("error", caught instanceof Error ? caught.message : "Gagal menghapus album.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="stack">
      {embedded ? null : (
        <div className="page-head">
          <div>
            <h2 className="page-title">Galeri kegiatan warga</h2>
            <p className="page-desc">
              Dokumentasi kerja bakti, posyandu, dan pertemuan warga. Menjadi arsip bersama
              sekaligus bahan cerita untuk warga baru.
            </p>
          </div>
          {isAdmin ? (
            <Button onClick={openCreate}>
              <Plus size={16} /> Tambah album
            </Button>
          ) : null}
        </div>
      )}

      {embedded ? (
        <div className="hub-section-head">
          <div>
            <h3>Galeri kegiatan</h3>
            <p>Arsip dokumentasi kerja bakti, posyandu, dan pertemuan warga.</p>
          </div>
          {isAdmin ? (
            <Button onClick={openCreate}>
              <Plus size={16} /> Tambah album
            </Button>
          ) : null}
        </div>
      ) : null}

      <div className="chip-row" role="group" aria-label="Filter kategori galeri">
        {categories.map((item) => (
          <button
            key={item}
            type="button"
            className={`chip ${category === item ? "is-active" : ""}`}
            onClick={() => setCategory(item)}
          >
            {item}
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Images size={24} />}
            title="Belum ada album"
            description="Dokumentasi kegiatan akan tampil di sini setelah pengurus menambahkannya."
            action={
              isAdmin ? (
                <Button size="sm" onClick={openCreate}>
                  <Plus size={15} /> Tambah album
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="gallery-grid">
          {items.map((item) => (
            <article className="gallery-card" key={item.id}>
              <button
                type="button"
                className={`gallery-cover cover-${item.cover}`}
                onClick={() => setViewing(item)}
                aria-label={`Buka album ${item.title}`}
              >
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    loading="lazy"
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                  />
                ) : null}
                <span className="gallery-badge">{item.category}</span>
                <span className="gallery-cover-label">
                  <Camera size={15} /> {COVER_TONES[item.cover] ?? "Dokumentasi"}
                </span>
              </button>
              <div className="gallery-body">
                <h3>{item.title}</h3>
                <p className="gallery-date">{formatDate(item.date)}</p>
                <p className="gallery-desc">{item.description}</p>
                <div className="gallery-actions">
                  <Button variant="ghost" size="sm" onClick={() => setViewing(item)}>
                    Lihat album
                  </Button>
                  {isAdmin ? (
                    <>
                      <IconButton label={`Ubah album ${item.title}`} onClick={() => openEdit(item)}>
                        <Pencil size={15} />
                      </IconButton>
                      <IconButton
                        label={`Hapus album ${item.title}`}
                        onClick={() => setDeleteTarget(item)}
                      >
                        <Trash2 size={15} />
                      </IconButton>
                    </>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={viewing !== null}
        onClose={() => setViewing(null)}
        title={viewing?.title ?? ""}
        description={viewing ? `${viewing.category} · ${formatDateLong(viewing.date)}` : undefined}
        wide
      >
        {viewing ? (
          <div className="lightbox">
            <div className={`lightbox-cover cover-${viewing.cover}`}>
              {viewing.imageUrl ? (
                <img
                  src={viewing.imageUrl}
                  alt={viewing.title}
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                />
              ) : (
                <span className="lightbox-placeholder">
                  <Camera size={28} /> Dokumentasi kegiatan {viewing.category.toLowerCase()}
                </span>
              )}
            </div>
            <p className="reader-lead">{viewing.description}</p>
            <Badge tone="brand">{viewing.category}</Badge>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={form.id ? "Ubah album" : "Tambah album kegiatan"}
        description="Album tampil pada galeri warga setelah disimpan."
        footer={
          <>
            <Button variant="secondary" onClick={() => setFormOpen(false)} disabled={saving}>
              Batal
            </Button>
            <Button type="submit" form="gallery-form" loading={saving}>
              {form.id ? "Simpan perubahan" : "Simpan album"}
            </Button>
          </>
        }
      >
        <form id="gallery-form" className="form-grid" onSubmit={submit}>
          <Field label="Judul album" htmlFor="gallery-title" className="span-2">
            <Input
              id="gallery-title"
              required
              placeholder="Contoh: Kerja bakti gang C"
              value={form.title}
              onChange={(event) =>
                setForm((current) => ({ ...current, title: event.target.value }))
              }
            />
          </Field>
          <Field label="Tanggal kegiatan" htmlFor="gallery-date">
            <Input
              id="gallery-date"
              type="date"
              required
              value={form.date}
              onChange={(event) =>
                setForm((current) => ({ ...current, date: event.target.value }))
              }
            />
          </Field>
          <Field label="Kategori" htmlFor="gallery-category">
            <Select
              id="gallery-category"
              value={form.category}
              onChange={(event) =>
                setForm((current) => ({ ...current, category: event.target.value }))
              }
            >
              {["Lingkungan", "Kesehatan", "Sosial", "Keamanan", "Pembangunan"].map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="Tautan foto (opsional)"
            htmlFor="gallery-url"
            className="span-2"
            hint="Tempel tautan gambar publik, misalnya dari album bersama. Tanpa tautan, album memakai sampul kategori."
          >
            <Input
              id="gallery-url"
              type="url"
              placeholder="https://"
              value={form.imageUrl}
              onChange={(event) =>
                setForm((current) => ({ ...current, imageUrl: event.target.value }))
              }
            />
          </Field>
          <Field label="Deskripsi" htmlFor="gallery-description" className="span-2">
            <Textarea
              id="gallery-description"
              required
              rows={4}
              placeholder="Ceritakan singkat kegiatan dan siapa yang terlibat."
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
        title="Hapus album?"
        description={`"${deleteTarget?.title ?? ""}" akan dihapus dari galeri warga.`}
        busy={deleting}
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
