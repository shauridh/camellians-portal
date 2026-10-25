import { useMemo, useState, type FormEvent } from "react";
import {
  Check,
  Clock,
  Lock,
  Plus,
  RotateCcw,
  Trash2,
  Users,
  Vote,
  X,
} from "lucide-react";
import { usePortal } from "../app/portal";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  Progress,
  Segmented,
  Textarea,
} from "../components/ui";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { useToast } from "../components/ToastProvider";
import { canManage } from "../domain/access";
import {
  isPollOpen,
  pollStatusLabel,
  tallyPoll,
  voteOf,
} from "../domain/polls";
import { formatDate, formatDateTime } from "../domain/format";
import type { Poll } from "../types";

type Filter = "aktif" | "selesai" | "semua";

export function PolingPage({ embedded = false }: { embedded?: boolean }) {
  const { user, polls, actions } = usePortal();
  const { push } = useToast();
  const isAdmin = canManage(user?.role);

  const [filter, setFilter] = useState<Filter>("aktif");
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [description, setDescription] = useState("");
  const [options, setOptions] = useState(["", "", ""]);
  const [closesAt, setClosesAt] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Poll | null>(null);
  const [deleting, setDeleting] = useState(false);

  const counts = useMemo(
    () => ({
      aktif: polls.filter((poll) => isPollOpen(poll)).length,
      selesai: polls.filter((poll) => !isPollOpen(poll)).length,
    }),
    [polls],
  );

  const visible = useMemo(() => {
    const filtered = polls.filter((poll) => {
      if (filter === "semua") return true;
      return filter === "aktif" ? isPollOpen(poll) : !isPollOpen(poll);
    });
    return filtered.sort((a, b) => b.createdAt - a.createdAt);
  }, [polls, filter]);

  function openCreate() {
    setQuestion("");
    setDescription("");
    setOptions(["", "", ""]);
    setClosesAt("");
    setError(null);
    setFormOpen(true);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const cleaned = options.map((option) => option.trim()).filter(Boolean);
    if (!question.trim()) return setError("Pertanyaan poling wajib diisi.");
    if (cleaned.length < 2) return setError("Isi minimal dua opsi jawaban.");
    if (new Set(cleaned).size !== cleaned.length) {
      return setError("Opsi tidak boleh sama.");
    }
    setSaving(true);
    setError(null);
    try {
      await actions.createPoll({
        question: question.trim(),
        description: description.trim(),
        options: cleaned,
        closesAt: closesAt ? new Date(closesAt).toISOString() : undefined,
      });
      push("success", "Poling baru dibuka untuk warga.");
      setFormOpen(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal membuat poling.");
    } finally {
      setSaving(false);
    }
  }

  async function submitVote(poll: Poll) {
    const optionId = choices[poll.id];
    if (!optionId) {
      push("info", "Pilih salah satu opsi sebelum mengirim suara.");
      return;
    }
    setBusyId(poll.id);
    try {
      await actions.votePoll(poll.id, optionId);
      push("success", "Suara Anda tercatat. Terima kasih sudah berpartisipasi.");
    } catch (caught) {
      push("error", caught instanceof Error ? caught.message : "Gagal mengirim suara.");
    } finally {
      setBusyId(null);
    }
  }

  async function toggleStatus(poll: Poll) {
    setBusyId(poll.id);
    try {
      await actions.setPollStatus(poll.id, isPollOpen(poll) ? "selesai" : "aktif");
      push("success", isPollOpen(poll) ? "Poling ditutup." : "Poling dibuka kembali.");
    } catch (caught) {
      push("error", caught instanceof Error ? caught.message : "Gagal memperbarui poling.");
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await actions.deletePoll(deleteTarget.id);
      push("success", "Poling dihapus.");
      setDeleteTarget(null);
    } catch (caught) {
      push("error", caught instanceof Error ? caught.message : "Gagal menghapus poling.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="stack">
      {embedded ? null : (
        <div className="page-head">
          <div>
            <h2 className="page-title">Suara warga</h2>
            <p className="page-desc">
              Satu warga, satu suara. Poling membantu pengurus mengambil keputusan dengan dasar
              yang terlihat, bukan asumsi di grup chat.
            </p>
          </div>
          {isAdmin ? (
            <Button onClick={openCreate}>
              <Plus size={16} /> Buat poling
            </Button>
          ) : (
            <Badge tone="brand">
              <Lock size={13} /> Suara tercatat rahasia
            </Badge>
          )}
        </div>
      )}

      {embedded ? (
        <div className="hub-section-head">
          <div>
            <h3>Poling warga</h3>
            <p>Satu warga, satu suara untuk keputusan bersama.</p>
          </div>
          {isAdmin ? (
            <Button onClick={openCreate}>
              <Plus size={16} /> Buat poling
            </Button>
          ) : null}
        </div>
      ) : null}

      <div className="agenda-switch">
        <Segmented
          label="Filter poling"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "aktif", label: "Aktif", count: counts.aktif },
            { value: "selesai", label: "Selesai", count: counts.selesai },
            { value: "semua", label: "Semua", count: polls.length },
          ]}
        />
        <p className="agenda-hint">
          Hasil ditampilkan setelah Anda memilih. Suara tidak dapat diubah agar rekapitulasi
          tetap sah.
        </p>
      </div>

      {visible.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Vote size={24} />}
            title="Belum ada poling"
            description={
              filter === "aktif"
                ? "Tidak ada poling aktif saat ini. Cek tab selesai untuk melihat hasil sebelumnya."
                : "Poling yang dibuat pengurus akan tampil di sini."
            }
            action={
              isAdmin ? (
                <Button size="sm" onClick={openCreate}>
                  <Plus size={15} /> Buat poling
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="poll-grid">
          {visible.map((poll) => {
            const tally = tallyPoll(poll);
            const chosen = voteOf(poll, user?.id);
            const open = isPollOpen(poll);
            const showResults = Boolean(chosen) || !open;
            const selected = choices[poll.id];
            return (
              <article className={`poll-card ${open ? "" : "is-closed"}`.trim()} key={poll.id}>
                <div className="poll-head">
                  <Badge tone={open ? "success" : "neutral"}>
                    {open ? <span className="pulse-dot" /> : <Lock size={12} />}{" "}
                    {pollStatusLabel(poll)}
                  </Badge>
                  <span className="poll-meta">
                    <Users size={14} /> {tally.total} suara
                  </span>
                </div>
                <h3>{poll.question}</h3>
                {poll.description ? <p className="poll-desc">{poll.description}</p> : null}

                {showResults ? (
                  <div className="poll-results">
                    {poll.options.map((option) => {
                      const share = tally.shares[option.id] ?? 0;
                      const isMine = chosen?.optionId === option.id;
                      return (
                        <div
                          key={option.id}
                          className={`poll-result ${isMine ? "is-mine" : ""}`.trim()}
                        >
                          <div className="poll-result-head">
                            <span>
                              {option.label}
                              {isMine ? (
                                <span className="mine-tag">
                                  <Check size={12} /> pilihan Anda
                                </span>
                              ) : null}
                            </span>
                            <strong>{Math.round(share * 100)}%</strong>
                          </div>
                          <Progress
                            value={share}
                            tone={isMine ? "success" : "brand"}
                            label={`Perolehan ${option.label}`}
                          />
                          <p className="poll-result-count">{tally.counts[option.id]} suara</p>
                        </div>
                      );
                    })}
                    {tally.total > 0 && tally.tie ? (
                      <p className="poll-note">Hasil sementara seimbang antar opsi teratas.</p>
                    ) : null}
                  </div>
                ) : (
                  <div className="poll-options">
                    {poll.options.map((option) => (
                      <label
                        key={option.id}
                        className={`poll-option ${
                          selected === option.id ? "is-selected" : ""
                        }`.trim()}
                      >
                        <input
                          type="radio"
                          name={`poll-${poll.id}`}
                          value={option.id}
                          checked={selected === option.id}
                          onChange={() =>
                            setChoices((current) => ({ ...current, [poll.id]: option.id }))
                          }
                        />
                        <span className="poll-radio" aria-hidden="true" />
                        <span>{option.label}</span>
                      </label>
                    ))}
                  </div>
                )}

                <div className="poll-foot">
                  <div className="poll-info">
                    <p>
                      Dibuat {formatDate(new Date(poll.createdAt).toISOString().slice(0, 10))} ·{" "}
                      {poll.createdByName}
                    </p>
                    {poll.closesAt ? (
                      <p>
                        <Clock size={13} />{" "}
                        {open ? "Berakhir" : "Ditutup"}{" "}
                        {formatDateTime(new Date(poll.closesAt).getTime())}
                      </p>
                    ) : null}
                  </div>
                  <div className="poll-actions">
                    {open && !chosen ? (
                      <Button
                        size="sm"
                        onClick={() => submitVote(poll)}
                        loading={busyId === poll.id}
                        disabled={!selected}
                      >
                        <Vote size={15} /> Kirim suara
                      </Button>
                    ) : null}
                    {isAdmin ? (
                      <>
                        <Button
                          variant="secondary"
                          size="sm"
                          loading={busyId === poll.id}
                          onClick={() => toggleStatus(poll)}
                        >
                          {open ? <Lock size={14} /> : <RotateCcw size={14} />}
                          {open ? "Tutup" : "Buka"}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteTarget(poll)}
                        >
                          <Trash2 size={14} /> Hapus
                        </Button>
                      </>
                    ) : null}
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
        title="Buat poling baru"
        description="Warga dapat memilih satu opsi. Hasil dapat dipakai sebagai bahan musyawarah."
        footer={
          <>
            <Button variant="secondary" onClick={() => setFormOpen(false)} disabled={saving}>
              Batal
            </Button>
            <Button type="submit" form="poll-form" loading={saving}>
              Buka poling
            </Button>
          </>
        }
      >
        <form id="poll-form" className="form-grid" onSubmit={submit}>
          <Field label="Pertanyaan" htmlFor="poll-question" className="span-2">
            <Input
              id="poll-question"
              required
              placeholder="Contoh: Prioritas penggunaan kas cluster bulan depan?"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
            />
          </Field>
          <Field label="Deskripsi (opsional)" htmlFor="poll-description" className="span-2">
            <Textarea
              id="poll-description"
              rows={3}
              placeholder="Konteks singkat agar warga memahami dampak pilihannya."
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </Field>
          <div className="span-2 options-block">
            <p className="options-label">Opsi jawaban</p>
            {options.map((option, index) => (
              <div className="option-row" key={index}>
                <Input
                  aria-label={`Opsi ${index + 1}`}
                  placeholder={`Opsi ${index + 1}`}
                  value={option}
                  onChange={(event) =>
                    setOptions((current) =>
                      current.map((value, position) =>
                        position === index ? event.target.value : value,
                      ),
                    )
                  }
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={`Hapus opsi ${index + 1}`}
                  disabled={options.length <= 2}
                  onClick={() =>
                    setOptions((current) => current.filter((_, position) => position !== index))
                  }
                >
                  <X size={15} />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={options.length >= 6}
              onClick={() => setOptions((current) => [...current, ""])}
            >
              <Plus size={14} /> Tambah opsi
            </Button>
          </div>
          <Field
            label="Batas waktu (opsional)"
            htmlFor="poll-close"
            className="span-2"
            hint="Kosongkan bila poling ditutup manual oleh pengurus."
          >
            <Input
              id="poll-close"
              type="datetime-local"
              value={closesAt}
              onChange={(event) => setClosesAt(event.target.value)}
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
        title="Hapus poling?"
        description={`"${deleteTarget?.question ?? ""}" beserta seluruh suara akan dihapus permanen.`}
        busy={deleting}
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
