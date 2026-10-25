import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  Megaphone,
  Newspaper,
  Pencil,
  Pin,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { usePortal } from "../app/portal";
import {
  Button,
  Card,
  EmptyState,
  Field,
  IconButton,
  Input,
  Modal,
  Textarea,
} from "../components/ui";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { useToast } from "../components/ToastProvider";
import { canManage } from "../domain/access";
import { formatDate, formatDateLong } from "../domain/format";
import type { InfoCategory, InfoPost } from "../types";

const CATEGORIES: InfoCategory[] = [
  "Pengumuman",
  "Kesehatan",
  "Keamanan",
  "Pembangunan",
  "Lingkungan",
];

const CATEGORY_CLASS: Record<InfoCategory, string> = {
  Pengumuman: "is-pengumuman",
  Kesehatan: "is-kesehatan",
  Keamanan: "is-keamanan",
  Pembangunan: "is-pembangunan",
  Lingkungan: "is-lingkungan",
};

interface PostForm {
  id?: string;
  title: string;
  category: InfoCategory;
  excerpt: string;
  body: string;
  pinned: boolean;
}

const emptyForm: PostForm = {
  title: "",
  category: "Pengumuman",
  excerpt: "",
  body: "",
  pinned: false,
};

export function InformasiPage({ embedded = false }: { embedded?: boolean }) {
  const { user, posts, actions } = usePortal();
  const { push } = useToast();
  const isAdmin = canManage(user?.role);

  const [category, setCategory] = useState<InfoCategory | "semua">("semua");
  const [query, setQuery] = useState("");
  const [reading, setReading] = useState<InfoPost | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<PostForm>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<InfoPost | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return [...posts]
      .filter((post) => category === "semua" || post.category === category)
      .filter(
        (post) =>
          !search ||
          `${post.title} ${post.excerpt} ${post.body}`.toLowerCase().includes(search),
      )
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return a.publishedAt < b.publishedAt ? 1 : -1;
      });
  }, [posts, category, query]);

  function openCreate() {
    setForm(emptyForm);
    setError(null);
    setFormOpen(true);
  }

  function openEdit(post: InfoPost) {
    setForm({
      id: post.id,
      title: post.title,
      category: post.category,
      excerpt: post.excerpt,
      body: post.body,
      pinned: post.pinned,
    });
    setError(null);
    setFormOpen(true);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!form.title.trim()) return setError("Judul informasi wajib diisi.");
    if (!form.excerpt.trim()) return setError("Ringkasan singkat wajib diisi.");
    if (!form.body.trim()) return setError("Isi informasi wajib diisi.");
    setSaving(true);
    setError(null);
    try {
      await actions.savePost({
        id: form.id,
        title: form.title.trim(),
        category: form.category,
        excerpt: form.excerpt.trim(),
        body: form.body.trim(),
        pinned: form.pinned,
      });
      push("success", form.id ? "Informasi diperbarui." : "Informasi baru diterbitkan.");
      setFormOpen(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal menyimpan informasi.");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await actions.deletePost(deleteTarget.id);
      push("success", "Informasi dihapus.");
      setDeleteTarget(null);
    } catch (caught) {
      push("error", caught instanceof Error ? caught.message : "Gagal menghapus informasi.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="stack">
      {embedded ? null : (
        <div className="page-head">
          <div>
            <h2 className="page-title">Kabar dari pengurus</h2>
            <p className="page-desc">
              Pengumuman resmi, informasi kesehatan, keamanan, dan pembangunan lingkungan.
              Satu sumber, tanpa tercecer di grup chat.
            </p>
          </div>
          {isAdmin ? (
            <Button onClick={openCreate}>
              <Plus size={16} /> Tulis informasi
            </Button>
          ) : null}
        </div>
      )}

      {embedded ? (
        <div className="hub-section-head">
          <div>
            <h3>Informasi & pengumuman</h3>
            <p>Kabar resmi pengurus, dari pengumuman sampai informasi lingkungan.</p>
          </div>
          {isAdmin ? (
            <Button onClick={openCreate}>
              <Plus size={16} /> Tulis informasi
            </Button>
          ) : null}
        </div>
      ) : null}

      <Card className="mobile-hidden">
        <div className="toolbar">
          <div className="toolbar-search">
            <Search size={16} aria-hidden="true" />
            <Input
              type="search"
              placeholder="Cari informasi"
              aria-label="Cari informasi"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <div className="chip-row" role="group" aria-label="Filter kategori informasi">
            <button
              type="button"
              className={`chip ${category === "semua" ? "is-active" : ""}`}
              onClick={() => setCategory("semua")}
            >
              Semua
            </button>
            {CATEGORIES.map((item) => (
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
        </div>
      </Card>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Newspaper size={24} />}
            title="Belum ada informasi"
            description="Coba kata kunci lain atau pilih kategori berbeda."
            action={
              isAdmin ? (
                <Button size="sm" onClick={openCreate}>
                  <Plus size={15} /> Tulis informasi
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="news-grid">
          {filtered.map((post, index) => {
            const featured = index === 0 && post.pinned;
            return (
              <article
                key={post.id}
                className={`news-card ${featured ? "news-featured" : ""}`.trim()}
              >
                <div className="news-top">
                  <span className={`category-badge ${CATEGORY_CLASS[post.category]}`}>
                    {post.category}
                  </span>
                  <span className="news-top-meta">
                    {post.pinned ? (
                      <span className="pin-badge">
                        <Pin size={11} /> Utama
                      </span>
                    ) : null}
                    <span className="news-date">{formatDate(post.publishedAt)}</span>
                  </span>
                </div>
                <h3>{post.title}</h3>
                <p className="news-excerpt">{post.excerpt}</p>
                <div className="news-foot">
                  <span className="news-author">{post.author}</span>
                  <div className="news-actions">
                    {isAdmin ? (
                      <>
                        <IconButton label={`Ubah ${post.title}`} onClick={() => openEdit(post)}>
                          <Pencil size={15} />
                        </IconButton>
                        <IconButton
                          label={`Hapus ${post.title}`}
                          onClick={() => setDeleteTarget(post)}
                        >
                          <Trash2 size={15} />
                        </IconButton>
                      </>
                    ) : null}
                    <Button variant="ghost" size="sm" onClick={() => setReading(post)}>
                      Baca <ArrowUpRight size={14} />
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={reading !== null}
        onClose={() => setReading(null)}
        title={reading?.title ?? ""}
        description={
          reading
            ? `${formatDateLong(reading.publishedAt)} · ${reading.author}`
            : undefined
        }
        wide
      >
        {reading ? (
          <div className="reader">
            <div className="reader-meta">
              <span className={`category-badge ${CATEGORY_CLASS[reading.category]}`}>
                {reading.category}
              </span>
              {reading.pinned ? (
                <span className="pin-badge">
                  <Pin size={11} /> Utama
                </span>
              ) : null}
            </div>
            <p className="reader-lead">{reading.excerpt}</p>
            {reading.body.split("\n\n").map((paragraph) => (
              <p key={paragraph.slice(0, 24)}>{paragraph}</p>
            ))}
          </div>
        ) : null}
      </Modal>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={form.id ? "Ubah informasi" : "Tulis informasi baru"}
        description="Tampil untuk seluruh warga setelah disimpan."
        wide
        footer={
          <>
            <Button variant="secondary" onClick={() => setFormOpen(false)} disabled={saving}>
              Batal
            </Button>
            <Button type="submit" form="post-form" loading={saving}>
              {form.id ? "Simpan perubahan" : "Terbitkan"}
            </Button>
          </>
        }
      >
        <form id="post-form" className="form-grid" onSubmit={submit}>
          <Field label="Judul" htmlFor="post-title" className="span-2">
            <Input
              id="post-title"
              required
              placeholder="Contoh: Kerja bakti serentak akhir bulan"
              value={form.title}
              onChange={(event) =>
                setForm((current) => ({ ...current, title: event.target.value }))
              }
            />
          </Field>
          <Field label="Kategori" htmlFor="post-category">
            <select
              id="post-category"
              className="input select"
              value={form.category}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  category: event.target.value as InfoCategory,
                }))
              }
            >
              {CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Sematkan di atas?" htmlFor="post-pinned">
            <label className="switch-row">
              <input
                id="post-pinned"
                type="checkbox"
                checked={form.pinned}
                onChange={(event) =>
                  setForm((current) => ({ ...current, pinned: event.target.checked }))
                }
              />
              <span>Jadikan pengumuman utama</span>
            </label>
          </Field>
          <Field
            label="Ringkasan"
            htmlFor="post-excerpt"
            className="span-2"
            hint="Satu sampai dua kalimat yang tampil pada daftar informasi."
          >
            <Input
              id="post-excerpt"
              required
              maxLength={220}
              value={form.excerpt}
              onChange={(event) =>
                setForm((current) => ({ ...current, excerpt: event.target.value }))
              }
            />
          </Field>
          <Field
            label="Isi informasi"
            htmlFor="post-body"
            className="span-2"
            hint="Pisahkan paragraf dengan satu baris kosong."
          >
            <Textarea
              id="post-body"
              required
              rows={8}
              value={form.body}
              onChange={(event) =>
                setForm((current) => ({ ...current, body: event.target.value }))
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
        title="Hapus informasi?"
        description={`"${deleteTarget?.title ?? ""}" akan dihapus dari portal warga.`}
        busy={deleting}
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />

      <div className="footnote">
        <Megaphone size={15} />
        <p>Informasi resmi hanya diterbitkan oleh pengurus melalui portal ini.</p>
      </div>
    </div>
  );
}
