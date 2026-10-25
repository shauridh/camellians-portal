import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowUpRight,
  Check,
  CreditCard,
  Eye,
  FileText,
  Landmark,
  Plus,
  ReceiptText,
  Search,
  ShieldCheck,
  Trash2,
  Wallet,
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
  Segmented,
  Select,
  Textarea,
} from "../components/ui";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { useToast } from "../components/ToastProvider";
import { CashFlowChart } from "../components/CashFlowChart";
import { canManage } from "../domain/access";
import {
  availableMonths,
  categoryBreakdown,
  currentPeriod,
  filterKas,
  firstUnpaidPeriod,
  formatPeriodsInText,
  householdMutations,
  monthlyFlow,
  proofCoverage,
  shiftPeriod,
  sortByDateDesc,
  summarizeKas,
} from "../domain/kas";
import {
  formatDate,
  formatMonth,
  formatRupiah,
  monthKey,
  todayISO,
} from "../domain/format";
import type { KasKind, KasMethod, KasStatus, KasTransaction } from "../types";

const KATEGORI = [
  "Iuran Warga",
  "Donasi",
  "Penjualan Limbah",
  "Operasional",
  "Kegiatan",
  "Pembangunan",
  "Keamanan",
  "Sosial",
];

interface KasForm {
  date: string;
  kind: KasKind;
  category: string;
  description: string;
  amount: string;
  method: KasMethod;
  note: string;
  proof: string;
  householdId: string;
}

function emptyForm(): KasForm {
  return {
    date: todayISO(),
    kind: "masuk",
    category: "Iuran Warga",
    description: "",
    amount: "",
    method: "transfer",
    note: "",
    proof: "",
    householdId: "",
  };
}

function statusLabel(status: KasStatus): string {
  if (status === "terverifikasi") return "Terverifikasi";
  if (status === "ditolak") return "Ditolak";
  return "Menunggu";
}

function statusTone(status: KasStatus): "success" | "danger" | "warning" {
  if (status === "terverifikasi") return "success";
  if (status === "ditolak") return "danger";
  return "warning";
}

export function KasPage({ embedded = false }: { embedded?: boolean }) {
  const { user, kas, households, settings, actions } = usePortal();
  const { push } = useToast();
  const isAdmin = canManage(user?.role);
  const months = availableMonths(kas);
  const period = currentPeriod();

  const [month, setMonth] = useState<string>("semua");
  const [kind, setKind] = useState<KasKind | "semua">("semua");
  const [query, setQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<KasForm>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [detail, setDetail] = useState<KasTransaction | null>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [payPeriod, setPayPeriod] = useState<string>(period);
  const [payMethod, setPayMethod] = useState<KasMethod>("transfer");
  const [payNote, setPayNote] = useState("");
  const [payError, setPayError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<KasTransaction | null>(null);

  const myHousehold = households.find((item) => item.id === user?.householdId) ?? null;
  const myMutations = householdMutations(kas, user?.householdId);
  const currentPayment = myMutations.find((tx) => tx.period === period);
  const pendingKas = sortByDateDesc(kas.filter((tx) => tx.status === "menunggu"));

  const filtered = useMemo(
    () => sortByDateDesc(filterKas(kas, { month, kind, query })),
    [kas, month, kind, query],
  );
  const summary = summarizeKas(kas);
  const filteredSummary = summarizeKas(filtered);
  const totalFlow = summary.masuk + summary.keluar;
  const incomeShare = totalFlow > 0 ? Math.round((summary.masuk / totalFlow) * 100) : 0;
  const expenseShare = totalFlow > 0 ? 100 - incomeShare : 0;
  const paymentState = currentPayment ? statusTone(currentPayment.status) : "warning";
  const breakdown = categoryBreakdown(kas, "keluar");
  const coverage = proofCoverage(kas);
  const flow = monthlyFlow(kas, 6);
  const totalExpense = breakdown.reduce((sum, item) => sum + item.total, 0);

  const sortedHouseholds = useMemo(
    () => [...households].sort((a, b) => a.address.localeCompare(b.address, "id", { numeric: true })),
    [households],
  );

  const periodOptions = useMemo(() => {
    const options = [period, shiftPeriod(period, -1), shiftPeriod(period, -2), shiftPeriod(period, -3)];
    return [...new Set(options)];
  }, [period]);

  const otherPayablePeriod = firstUnpaidPeriod(
    periodOptions.filter((option) => option !== period),
    myMutations,
  );

  function paymentFor(targetPeriod: string): KasTransaction | undefined {
    return myMutations.find((tx) => tx.period === targetPeriod);
  }

  function openForm() {
    setForm(emptyForm());
    setFormError(null);
    setFormOpen(true);
  }

  async function submitForm(event: FormEvent) {
    event.preventDefault();
    const amount = Number(form.amount);
    if (!form.description.trim()) return setFormError("Keterangan transaksi wajib diisi.");
    if (!form.category.trim()) return setFormError("Kategori wajib diisi.");
    if (!Number.isFinite(amount) || amount <= 0) {
      return setFormError("Nominal harus berupa angka lebih dari nol.");
    }
    if (form.kind === "masuk" && form.category === "Iuran Warga" && !form.householdId) {
      return setFormError("Pilih rumah pembayar iuran.");
    }
    setSaving(true);
    setFormError(null);
    try {
      await actions.addKas({
        date: form.date,
        kind: form.kind,
        category: form.category.trim(),
        description: form.description.trim(),
        amount,
        method: form.method,
        note: form.note.trim() || undefined,
        proof: form.proof.trim() || undefined,
        householdId: form.householdId || undefined,
      });
      push("success", "Transaksi kas tersimpan dan langsung terlihat warga.");
      setFormOpen(false);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Gagal menyimpan transaksi.");
    } finally {
      setSaving(false);
    }
  }

  async function submitPayment(event: FormEvent) {
    event.preventDefault();
    setPaying(true);
    setPayError(null);
    try {
      await actions.payKas({ period: payPeriod, method: payMethod, note: payNote });
      push("success", "Pembayaran iuran terkirim. Pengurus akan memverifikasi.");
      setPayOpen(false);
      setPayNote("");
    } catch (error) {
      setPayError(error instanceof Error ? error.message : "Gagal mengirim pembayaran.");
    } finally {
      setPaying(false);
    }
  }

  async function updateStatus(id: string, status: KasStatus) {
    setBusyId(id);
    try {
      await actions.setKasStatus(id, status);
      push("success", status === "terverifikasi" ? "Pembayaran diverifikasi." : "Pembayaran ditolak.");
      setRejectTarget(null);
    } catch (error) {
      push("error", error instanceof Error ? error.message : "Gagal memperbarui pembayaran.");
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await actions.deleteKas(deleteTarget);
      push("success", "Transaksi dihapus dari catatan kas.");
      setDeleteTarget(null);
    } catch (error) {
      push("error", error instanceof Error ? error.message : "Gagal menghapus transaksi.");
    } finally {
      setDeleting(false);
    }
  }

  function openPayment(target = period) {
    setPayPeriod(target);
    setPayMethod("transfer");
    setPayNote("");
    setPayError(null);
    setPayOpen(true);
  }

  // Deep link dari Beranda: "Bayar iuran" datang sebagai ?bayar=1 dan langsung
  // membuka formulir untuk bulan yang benar-benar bisa dibayar.
  const [params, setParams] = useSearchParams();
  const payRequested = params.get("bayar") === "1";

  useEffect(() => {
    if (!payRequested) return;
    if (!isAdmin && myHousehold) {
      const currentPayable = !currentPayment || currentPayment.status === "ditolak";
      const target = currentPayable ? period : otherPayablePeriod;
      if (target) openPayment(target);
    }
    const next = new URLSearchParams(params);
    next.delete("bayar");
    setParams(next, { replace: true });
    // Flag hanya dibaca sekali; parameter dibersihkan agar muat ulang tidak membuka ulang.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payRequested]);

  return (
    <div className="stack ledger-page kas-page">
      {embedded ? (
        <div className="hub-section-head ledger-section-head">
          <div>
            <p className="ledger-kicker">Buku kas</p>
            <h3>Kas warga</h3>
            <p>Iuran dari portal diverifikasi pengurus; mutasi tiap rumah bersifat privat.</p>
          </div>
          {isAdmin ? (
            <Button onClick={openForm}>
              <Plus size={16} /> Catat transaksi
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="page-head ledger-section-head">
          <div>
            <p className="ledger-kicker">Buku kas</p>
            <h2 className="page-title">Kas warga</h2>
            <p className="page-desc">
              Iuran, penjualan limbah, dan pengeluaran tercatat terbuka. Setiap pembayaran
              diverifikasi pengurus sebelum masuk saldo.
            </p>
          </div>
          {isAdmin ? (
            <Button onClick={openForm}>
              <Plus size={16} /> Catat transaksi
            </Button>
          ) : (
            <Badge tone="brand">
              <ShieldCheck size={13} /> Akses baca untuk warga
            </Badge>
          )}
        </div>
      )}

      {!isAdmin ? (
        <Card material="kertas" className="my-payment-card ledger-slip">
          <CardHead
            title={`Iuran ${formatMonth(period)}`}
            subtitle={
              myHousehold
                ? `Rumah ${myHousehold.address} · hanya Anda dan pengurus yang dapat melihat mutasi ini`
                : "Akun belum terhubung ke rumah. Pilih rumah di tab Profil."
            }
            action={
              myHousehold ? (
                currentPayment?.status === "terverifikasi" ? (
                  <Badge tone="success">Lunas</Badge>
                ) : currentPayment?.status === "menunggu" ? (
                  <Badge tone="warning">Menunggu verifikasi</Badge>
                ) : currentPayment?.status === "ditolak" ? (
                  <Badge tone="danger">Ditolak</Badge>
                ) : (
                  <Badge tone="neutral">Belum dibayar</Badge>
                )
              ) : undefined
            }
          />
          <div className="card-body">
            <div className="pay-summary">
              <div>
                <p className="pay-label">Nominal iuran</p>
                <p className="pay-amount">{formatRupiah(settings.kasNominal)}</p>
                <p className="pay-foot">per rumah per bulan · ditetapkan pengurus</p>
              </div>
              {myHousehold ? (
                <div className="pay-actions">
                  {!currentPayment || currentPayment.status === "ditolak" ? (
                    <Button onClick={() => openPayment(period)}>
                      <CreditCard size={16} /> Bayar iuran
                    </Button>
                  ) : (
                    <Button variant="secondary" onClick={() => setDetail(currentPayment)}>
                      <ReceiptText size={16} /> Lihat bukti catat
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={!otherPayablePeriod}
                    onClick={() => {
                      if (otherPayablePeriod) openPayment(otherPayablePeriod);
                    }}
                    title={
                      otherPayablePeriod
                        ? `Bayar iuran ${formatMonth(otherPayablePeriod)}`
                        : "Semua bulan pada daftar sudah dibayar atau menunggu verifikasi."
                    }
                  >
                    Bayar bulan lain
                  </Button>
                </div>
              ) : null}
            </div>
          </div>
        </Card>
      ) : null}

      {isAdmin && pendingKas.length > 0 ? (
        <Card material="kertas" className="verification-card">
          <CardHead
            title="Menunggu verifikasi iuran"
            subtitle={`${pendingKas.length} pembayaran dari portal · total ${formatRupiah(
              pendingKas.reduce((sum, tx) => sum + tx.amount, 0),
            )}`}
            action={<Badge tone="warning">Perlu tindakan</Badge>}
          />
          <div className="card-body flush">
            <ul className="verify-list">
              {pendingKas.map((tx) => (
                <li key={tx.id}>
                  <span className="verify-avatar">{tx.householdLabel?.split(" ").pop() ?? "?"}</span>
                  <span className="verify-text">
                    <strong>{formatPeriodsInText(tx.householdLabel ?? tx.description)}</strong>
                    <small>
                      {formatMonth(tx.period ?? monthKey(tx.date))} · {tx.method ?? "transfer"} ·{" "}
                      {tx.createdByName}
                    </small>
                    {tx.note ? <small className="verify-note">{tx.note}</small> : null}
                  </span>
                  <span className="verify-amount">{formatRupiah(tx.amount)}</span>
                  <span className="verify-actions">
                    <IconButton
                      label={`Verifikasi pembayaran ${tx.householdLabel ?? tx.id}`}
                      className="approve"
                      disabled={busyId === tx.id}
                      onClick={() => updateStatus(tx.id, "terverifikasi")}
                    >
                      <Check size={16} />
                    </IconButton>
                    <IconButton
                      label={`Tolak pembayaran ${tx.householdLabel ?? tx.id}`}
                      className="reject"
                      disabled={busyId === tx.id}
                      onClick={() => setRejectTarget(tx)}
                    >
                      <X size={16} />
                    </IconButton>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      ) : null}

      <div
        className="stat-row ledger-strip cash-summary"
        role="group"
        aria-label="Ringkasan kas"
      >
        <article className="stat-card stat-emphasis cash-balance">
          <span className="stat-icon">
            <Wallet size={18} />
          </span>
          <p className="stat-label">Saldo kas</p>
          <p className="stat-value">{formatRupiah(summary.saldo)}</p>
          <p className="stat-foot">{summary.count} transaksi terverifikasi</p>
        </article>
        <article className="stat-card cash-flow">
          <div className="cash-flow-head">
            <p className="stat-label">Arus kas</p>
            <span className="cash-flow-period">Seluruh periode</span>
          </div>
          <div
            className={`cash-flow-bar ${totalFlow === 0 ? "is-empty" : ""}`}
            aria-hidden="true"
          >
            {totalFlow > 0 ? (
              <>
                <span className="cash-flow-in" style={{ width: `${incomeShare}%` }} />
                <span className="cash-flow-out" style={{ width: `${expenseShare}%` }} />
              </>
            ) : null}
          </div>
          <div className="cash-flow-legend">
            <span>
              <i className="is-in" aria-hidden="true" /> Masuk{" "}
              <strong className="amount-in">{formatRupiah(summary.masuk)}</strong>
            </span>
            <span>
              <i className="is-out" aria-hidden="true" /> Keluar{" "}
              <strong className="amount-out">{formatRupiah(summary.keluar)}</strong>
            </span>
          </div>
        </article>
        <article
          className={`stat-card cash-status ${
            isAdmin ? (summary.pendingCount > 0 ? "is-warning" : "is-success") : `is-${paymentState}`
          }`}
        >
          <span className="stat-icon stat-icon-amber">
            <ReceiptText size={18} />
          </span>
          <p className="stat-label">{isAdmin ? "Menunggu verifikasi" : "Status iuran Anda"}</p>
          <p className="stat-value">
            {isAdmin ? `${summary.pendingCount} catatan` : currentPayment ? statusLabel(currentPayment.status) : "Belum"}
          </p>
          <p className="stat-foot">
            {isAdmin
              ? `${formatRupiah(summary.pendingAmount)} belum masuk saldo`
              : formatMonth(period)}
          </p>
        </article>
      </div>

      <div className="kas-grid">
        <div className="stack">
          {!isAdmin ? (
            <Card material="kertas">
              <CardHead
                title="Mutasi kas rumah saya"
                subtitle={
                  myHousehold
                    ? `${myMutations.length} catatan pembayaran ${myHousehold.address} · privat`
                    : "Pilih rumah terlebih dahulu agar mutasi tampil"
                }
                action={<Badge tone="neutral">Hanya rumah Anda</Badge>}
              />
              <div className="card-body flush">
                {myMutations.length === 0 ? (
                  <EmptyState
                    icon={<ReceiptText size={22} />}
                    title="Belum ada mutasi"
                    description="Pembayaran iuran yang Anda kirim akan tercatat di sini."
                    action={
                      myHousehold ? (
                        <Button size="sm" onClick={() => openPayment(period)}>
                          <CreditCard size={15} /> Bayar iuran
                        </Button>
                      ) : undefined
                    }
                  />
                ) : (
                  <ul className="mutation-list">
                    {myMutations.map((tx) => (
                      <li key={tx.id} className="row-clickable">
                        <span className="mutation-period">
                          {tx.period ? formatMonth(tx.period) : formatDate(tx.date)}
                        </span>
                        <span className="mutation-text">
                          <strong>{formatPeriodsInText(tx.description)}</strong>
                          <small>
                            {formatDate(tx.date)} · {tx.method ?? "transfer"}
                            {tx.verifiedByName ? ` · diverifikasi ${tx.verifiedByName}` : ""}
                          </small>
                        </span>
                        <span className="mutation-amount">{formatRupiah(tx.amount)}</span>
                        <Badge tone={statusTone(tx.status)}>{statusLabel(tx.status)}</Badge>
                        <IconButton
                          className="row-hit"
                          label={`Rincian pembayaran ${formatPeriodsInText(tx.description)}`}
                          onClick={() => setDetail(tx)}
                        >
                          <Eye size={15} />
                        </IconButton>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </Card>
          ) : null}

          <Card material="kertas" className="kas-transactions">
            <CardHead
              title="Rincian transaksi"
              subtitle={`${filtered.length} transaksi · masuk ${formatRupiah(
                filteredSummary.masuk,
              )} · keluar ${formatRupiah(filteredSummary.keluar)}`}
            />
            <div className="toolbar">
              <div className="toolbar-search">
                <Search size={16} aria-hidden="true" />
                <Input
                  type="search"
                  placeholder="Cari keterangan atau kategori"
                  aria-label="Cari transaksi"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
              <Select
                aria-label="Filter bulan"
                value={month}
                onChange={(event) => setMonth(event.target.value)}
              >
                <option value="semua">Semua bulan</option>
                {months.map((key) => (
                  <option key={key} value={key}>
                    {formatMonth(key)}
                  </option>
                ))}
              </Select>
              <Segmented
                label="Jenis transaksi"
                value={kind}
                onChange={setKind}
                options={[
                  { value: "semua", label: "Semua" },
                  { value: "masuk", label: "Masuk" },
                  { value: "keluar", label: "Keluar" },
                ]}
              />
            </div>

            <div className="card-body flush">
              {filtered.length === 0 ? (
                <EmptyState
                  icon={<Landmark size={22} />}
                  title="Tidak ada transaksi"
                  description="Ubah filter atau catat transaksi baru untuk melihat data di sini."
                />
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th scope="col">Tanggal</th>
                        <th scope="col">Keterangan</th>
                        <th scope="col">Rumah</th>
                        <th scope="col">Kategori</th>
                        <th scope="col" className="num">
                          Nominal
                        </th>
                        <th scope="col">Status</th>
                        <th scope="col" className="shrink">
                          Aksi
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((tx) => (
                        <tr key={tx.id} className="row-clickable">
                          <td data-label="Tanggal" className="cell-muted nowrap">
                            {formatDate(tx.date)}
                          </td>
                          <td data-label="Keterangan">
                            <span className="cell-strong">
                              {formatPeriodsInText(tx.description)}
                            </span>
                            {tx.note ? (
                              <span className="cell-sub">{formatPeriodsInText(tx.note)}</span>
                            ) : null}
                          </td>
                          <td data-label="Rumah" className="cell-muted">
                            {tx.householdLabel ?? (tx.category === "Iuran Warga" ? "Rumah lain" : "—")}
                          </td>
                          <td data-label="Kategori">
                            <Badge tone={tx.kind === "masuk" ? "success" : "neutral"}>
                              {tx.category}
                            </Badge>
                          </td>
                          <td data-label="Nominal" className="num">
                            <span className={tx.kind === "masuk" ? "amount-in" : "amount-out"}>
                              {tx.kind === "masuk" ? "+" : "−"}
                              {formatRupiah(tx.amount)}
                            </span>
                          </td>
                          <td data-label="Status">
                            <Badge tone={statusTone(tx.status)}>{statusLabel(tx.status)}</Badge>
                          </td>
                          <td data-label="Aksi" className="cell-actions">
                            <IconButton
                              className="row-hit"
                              label={`Buka rincian ${formatPeriodsInText(tx.description)}`}
                              onClick={() => setDetail(tx)}
                            >
                              <Eye size={16} />
                            </IconButton>
                            {isAdmin ? (
                              <IconButton
                                className="row-extra"
                                label={`Hapus transaksi ${formatPeriodsInText(tx.description)}`}
                                onClick={() => setDeleteTarget(tx.id)}
                              >
                                <Trash2 size={16} />
                              </IconButton>
                            ) : null}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </Card>

          <Card material="kertas">
            <CardHead
              title="Arus kas enam bulan"
              subtitle={`Bulan berjalan: ${formatMonth(monthKey(todayISO()))}`}
            />
            <div className="card-body">
              <CashFlowChart data={flow} />
            </div>
          </Card>
        </div>

        <div className="stack">
          <Card material="kertas">
            <CardHead
              title="Ke mana uang pergi"
              subtitle="Akumulasi pengeluaran per kategori"
            />
            <div className="card-body">
              {breakdown.length === 0 ? (
                <EmptyState
                  icon={<ArrowUpRight size={20} />}
                  title="Belum ada pengeluaran"
                  description="Rincian akan muncul setelah pengeluaran dicatat."
                />
              ) : (
                <ul className="breakdown">
                  {breakdown.map((item) => (
                    <li key={item.category}>
                      <div className="breakdown-head">
                        <span>{item.category}</span>
                        <strong>{formatRupiah(item.total)}</strong>
                      </div>
                      <Progress value={item.share} label={`Porsi ${item.category}`} />
                      <p className="breakdown-foot">
                        {Math.round(item.share * 100)}% dari {formatRupiah(totalExpense)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>

          <Card material="kertas" className="transparency-card">
            <CardHead title="Prinsip transparansi" />
            <div className="card-body">
              <ul className="principle-list">
                <li>
                  <ShieldCheck size={16} />
                  <div>
                    <strong>Bukti, bukan sekadar angka</strong>
                    <p>Transaksi pengurus mencantumkan referensi kuitansi atau nota.</p>
                  </div>
                </li>
                <li>
                  <CreditCard size={16} />
                  <div>
                    <strong>Iuran dari portal</strong>
                    <p>
                      Pembayaran warga berstatus menunggu sampai pengurus memverifikasi, baru
                      dihitung ke saldo.
                    </p>
                  </div>
                </li>
                <li>
                  <FileText size={16} />
                  <div>
                    <strong>Mutasi per rumah privat</strong>
                    <p>
                      Riwayat pembayaran hanya terlihat oleh rumah yang bersangkutan dan
                      pengurus.
                    </p>
                  </div>
                </li>
              </ul>
            </div>
          </Card>

          {!isAdmin && myHousehold ? (
            <Card material="kertas">
              <CardHead title="Bukti tercatat" subtitle={`${coverage.withProof} dari ${coverage.total} transaksi`} />
              <div className="card-body">
                <Progress value={coverage.percent} tone="success" label="Transaksi dengan bukti" />
                <p className="card-note">
                  {Math.round(coverage.percent * 100)}% transaksi pengurus memiliki referensi
                  bukti. Anda dapat menanyakannya pada forum warga.
                </p>
              </div>
            </Card>
          ) : null}
        </div>
      </div>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Catat transaksi kas"
        description="Transaksi pengurus langsung terverifikasi. Isi tanggal aslinya untuk mencatat transaksi sebelum aplikasi dipakai."
        footer={
          <>
            <Button variant="secondary" onClick={() => setFormOpen(false)} disabled={saving}>
              Batal
            </Button>
            <Button type="submit" form="kas-form" loading={saving}>
              Simpan transaksi
            </Button>
          </>
        }
      >
        <form id="kas-form" className="form-grid" onSubmit={submitForm}>
          <div className="field">
            <span className="field-label">Jenis transaksi</span>
            <Segmented
              label="Jenis transaksi"
              value={form.kind}
              onChange={(value) => setForm((current) => ({ ...current, kind: value }))}
              options={[
                { value: "masuk", label: "Pemasukan" },
                { value: "keluar", label: "Pengeluaran" },
              ]}
            />
          </div>
          <Field
            label="Tanggal"
            htmlFor="kas-date"
            hint="Boleh tanggal lampau; transaksi masuk ke bulan tersebut."
          >
            <Input
              id="kas-date"
              type="date"
              required
              value={form.date}
              onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))}
            />
          </Field>
          <Field label="Keterangan" htmlFor="kas-desc" className="span-2">
            <Input
              id="kas-desc"
              required
              placeholder="Contoh: Penjualan minyak jelantah 20 liter"
              value={form.description}
              onChange={(event) =>
                setForm((current) => ({ ...current, description: event.target.value }))
              }
            />
          </Field>
          <Field label="Kategori" htmlFor="kas-category">
            <Input
              id="kas-category"
              required
              list="kas-kategori-list"
              value={form.category}
              onChange={(event) =>
                setForm((current) => ({ ...current, category: event.target.value }))
              }
            />
            <datalist id="kas-kategori-list">
              {KATEGORI.map((kategori) => (
                <option key={kategori} value={kategori} />
              ))}
            </datalist>
          </Field>
          <Field label="Metode" htmlFor="kas-method">
            <Select
              id="kas-method"
              value={form.method}
              onChange={(event) =>
                setForm((current) => ({ ...current, method: event.target.value as KasMethod }))
              }
            >
              <option value="transfer">Transfer</option>
              <option value="tunai">Tunai</option>
            </Select>
          </Field>
          {form.kind === "masuk" && form.category === "Iuran Warga" ? (
            <Field
              label="Rumah pembayar"
              htmlFor="kas-household"
              className="span-2"
              hint="Iuran tercatat per rumah; periodenya mengikuti tanggal transaksi."
            >
              <Select
                id="kas-household"
                required
                value={form.householdId}
                onChange={(event) =>
                  setForm((current) => ({ ...current, householdId: event.target.value }))
                }
              >
                <option value="">Pilih rumah…</option>
                {sortedHouseholds.map((household) => (
                  <option key={household.id} value={household.id}>
                    {household.address}
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}
          <Field
            label="Nominal"
            htmlFor="kas-amount"
            hint={Number(form.amount) > 0 ? formatRupiah(Number(form.amount)) : "Dalam rupiah, tanpa titik."}
          >
            <Input
              id="kas-amount"
              type="number"
              min="1"
              step="1"
              required
              inputMode="numeric"
              placeholder="80000"
              value={form.amount}
              onChange={(event) =>
                setForm((current) => ({ ...current, amount: event.target.value }))
              }
            />
          </Field>
          <Field label="Catatan (opsional)" htmlFor="kas-note" className="span-2">
            <Input
              id="kas-note"
              placeholder="Contoh: hasil negosiasi dengan pengepul"
              value={form.note}
              onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))}
            />
          </Field>
          <Field
            label="Bukti / referensi (opsional)"
            htmlFor="kas-proof"
            className="span-2"
            hint="Nomor kuitansi, nota, atau tautan arsip."
          >
            <Input
              id="kas-proof"
              placeholder="Kuitansi #KWT-1043"
              value={form.proof}
              onChange={(event) => setForm((current) => ({ ...current, proof: event.target.value }))}
            />
          </Field>
          {formError ? (
            <p className="form-error span-2" role="alert">
              {formError}
            </p>
          ) : null}
        </form>
      </Modal>

      <Modal
        open={payOpen}
        onClose={() => setPayOpen(false)}
        title="Bayar iuran warga"
        description="Pembayaran tercatat atas nama rumah Anda dan diverifikasi pengurus."
        footer={
          <>
            <Button variant="secondary" onClick={() => setPayOpen(false)} disabled={paying}>
              Batal
            </Button>
            <Button type="submit" form="pay-form" loading={paying}>
              Kirim pembayaran
            </Button>
          </>
        }
      >
        <form id="pay-form" className="form-grid" onSubmit={submitPayment}>
          <Field label="Bulan iuran" htmlFor="pay-period">
            <Select
              id="pay-period"
              value={payPeriod}
              onChange={(event) => setPayPeriod(event.target.value)}
            >
              {periodOptions.map((option) => {
                const existing = paymentFor(option);
                const blocked =
                  existing?.status === "terverifikasi" || existing?.status === "menunggu";
                return (
                  <option key={option} value={option} disabled={blocked}>
                    {formatMonth(option)} ·{" "}
                    {existing
                      ? existing.status === "terverifikasi"
                        ? "Lunas"
                        : statusLabel(existing.status)
                      : "Belum dibayar"}
                  </option>
                );
              })}
            </Select>
          </Field>
          <Field label="Metode pembayaran" htmlFor="pay-method">
            <Select
              id="pay-method"
              value={payMethod}
              onChange={(event) => setPayMethod(event.target.value as KasMethod)}
            >
              <option value="transfer">Transfer bank</option>
              <option value="tunai">Tunai ke pengurus</option>
            </Select>
          </Field>
          <div className="pay-box span-2">
            <span>Nominal yang dibayar</span>
            <strong>{formatRupiah(settings.kasNominal)}</strong>
            <small>{formatMonth(payPeriod)} · rumah {myHousehold?.address ?? "—"}</small>
          </div>
          <Field label="Catatan (opsional)" htmlFor="pay-note" className="span-2">
            <Textarea
              id="pay-note"
              rows={2}
              placeholder="Contoh: transfer BCA, 23 Okt 2026"
              value={payNote}
              onChange={(event) => setPayNote(event.target.value)}
            />
          </Field>
          <p className="card-note span-2">
            Pengurus memeriksa pembayaran sebelum masuk saldo. Status akan berubah menjadi
            “Terverifikasi” pada mutasi rumah Anda.
          </p>
          {payError ? (
            <p className="form-error span-2" role="alert">
              {payError}
            </p>
          ) : null}
        </form>
      </Modal>

      <Modal
        open={detail !== null}
        onClose={() => setDetail(null)}
        title="Rincian transaksi"
        description={
          detail?.householdLabel
            ? `Tercatat untuk ${detail.householdLabel}`
            : "Transaksi kas warga"
        }
      >
        {detail ? (
          <div className="tx-detail">
            <div className={`tx-detail-hero ${detail.kind === "masuk" ? "is-in" : "is-out"}`}>
              <span>{detail.kind === "masuk" ? "Pemasukan" : "Pengeluaran"}</span>
              <strong>
                {detail.kind === "masuk" ? "+" : "−"}
                {formatRupiah(detail.amount)}
              </strong>
              <div className="tx-detail-tags">
                <Badge tone={statusTone(detail.status)}>{statusLabel(detail.status)}</Badge>
                <span className="tx-chip">{detail.category}</span>
                <span className="tx-chip">{formatDate(detail.date)}</span>
                {detail.method ? (
                  <span className="tx-chip">
                    {detail.method === "transfer" ? "Transfer" : "Tunai"}
                  </span>
                ) : null}
              </div>
            </div>
            <p className="tx-detail-desc">{formatPeriodsInText(detail.description)}</p>
            <dl className="tx-meta">
              {detail.householdLabel ? (
                <div>
                  <dt>Rumah</dt>
                  <dd>{detail.householdLabel}</dd>
                </div>
              ) : null}
              {detail.period ? (
                <div>
                  <dt>Periode</dt>
                  <dd>{formatMonth(detail.period)}</dd>
                </div>
              ) : null}
              <div>
                <dt>Dicatat</dt>
                <dd>{detail.createdByName}</dd>
              </div>
              {detail.verifiedByName ? (
                <div>
                  <dt>Diverifikasi</dt>
                  <dd>{detail.verifiedByName}</dd>
                </div>
              ) : null}
              {detail.note ? (
                <div>
                  <dt>Catatan</dt>
                  <dd>{detail.note}</dd>
                </div>
              ) : null}
              {detail.proof ? (
                <div>
                  <dt>Bukti</dt>
                  <dd>{detail.proof}</dd>
                </div>
              ) : null}
            </dl>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Hapus transaksi kas?"
        description="Transaksi akan hilang dari catatan warga. Pastikan koreksi ini memang disepakati pengurus."
        busy={deleting}
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={rejectTarget !== null}
        title="Tolak pembayaran iuran?"
        description={
          rejectTarget
            ? `Pembayaran ${formatRupiah(rejectTarget.amount)} dari ${
                rejectTarget.householdLabel ?? "warga"
              } untuk ${formatMonth(
                rejectTarget.period ?? monthKey(rejectTarget.date),
              )} akan ditandai Ditolak. Warga tetap dapat mengirim ulang pembayaran.`
            : ""
        }
        confirmLabel="Tolak pembayaran"
        busy={busyId !== null && busyId === rejectTarget?.id}
        onConfirm={() => {
          if (rejectTarget) void updateStatus(rejectTarget.id, "ditolak");
        }}
        onClose={() => setRejectTarget(null)}
      />
    </div>
  );
}
