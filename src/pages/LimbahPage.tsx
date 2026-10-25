import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Crown,
  Droplets,
  Home,
  Package,
  Plus,
  Recycle,
  Scale,
  Settings2,
  ShoppingBag,
  Trophy,
  Wallet,
} from "lucide-react";
import { usePortal } from "../app/portal";
import {
  Button,
  Card,
  CardHead,
  EmptyState,
  Field,
  Input,
  Modal,
  Segmented,
  Select,
  Textarea,
} from "../components/ui";
import { useToast } from "../components/ToastProvider";
import { canManage } from "../domain/access";
import {
  convertMeasureValue,
  depositValue,
  depositsForMonth,
  formatMass,
  formatVolume,
  parseMassGr,
  parseVolumeMl,
  rankOf,
  summarizeDeposits,
  type MassUnit,
  type VolumeUnit,
} from "../domain/waste";
import { formatDate, formatRupiah, monthKey, todayISO } from "../domain/format";

type SaleType = "minyak" | "botol";

export function LimbahPage({ embedded = false }: { embedded?: boolean }) {
  const { user, households, deposits, settings, leaderboard, actions } = usePortal();
  const { push } = useToast();
  const isAdmin = canManage(user?.role);
  const myRank = rankOf(leaderboard, user?.householdId);

  const [formOpen, setFormOpen] = useState(false);
  const [formHouseholdId, setFormHouseholdId] = useState(user?.householdId ?? "");
  const [date, setDate] = useState(todayISO());
  const [minyakValue, setMinyakValue] = useState("");
  const [minyakUnit, setMinyakUnit] = useState<VolumeUnit>("ml");
  const [botolValue, setBotolValue] = useState("");
  const [botolUnit, setBotolUnit] = useState<MassUnit>("gr");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saleOpen, setSaleOpen] = useState(false);
  const [saleDate, setSaleDate] = useState(todayISO());
  const [saleType, setSaleType] = useState<SaleType>("minyak");
  const [saleQty, setSaleQty] = useState("");
  const [saleNote, setSaleNote] = useState("");
  const [saleError, setSaleError] = useState<string | null>(null);
  const [selling, setSelling] = useState(false);

  const sortedHouseholds = useMemo(
    () =>
      [...households].sort((a, b) =>
        a.address.localeCompare(b.address, "id", { numeric: true }),
      ),
    [households],
  );

  const visibleDeposits = useMemo(() => {
    const scoped = isAdmin
      ? deposits
      : deposits.filter((deposit) => deposit.householdId === user?.householdId);
    return [...scoped].sort((a, b) => (a.date < b.date ? 1 : b.createdAt - a.createdAt));
  }, [deposits, isAdmin, user?.householdId]);

  const myDeposits = deposits.filter((deposit) => deposit.householdId === user?.householdId);
  const mySummary = summarizeDeposits(myDeposits, settings);
  const allSummary = summarizeDeposits(deposits, settings);
  const clusterThisMonth = summarizeDeposits(
    deposits.filter((deposit) => monthKey(deposit.date) === monthKey(todayISO())),
    settings,
  );
  const myThisMonth = summarizeDeposits(
    depositsForMonth(myDeposits, monthKey(todayISO())),
    settings,
  );
  const scopeSummary = isAdmin ? allSummary : mySummary;
  const monthSummary = isAdmin ? clusterThisMonth : myThisMonth;
  const compareSummary = isAdmin ? allSummary : clusterThisMonth;
  const oilShare =
    compareSummary.minyakMl > 0
      ? Math.min(100, Math.round((monthSummary.minyakMl / compareSummary.minyakMl) * 100))
      : 0;
  const bottleShare =
    compareSummary.botolGr > 0
      ? Math.min(100, Math.round((monthSummary.botolGr / compareSummary.botolGr) * 100))
      : 0;
  const topEntries = leaderboard.slice(0, 5);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const minyakMl = parseVolumeMl(minyakValue, minyakUnit);
    const botolGr = parseMassGr(botolValue, botolUnit);
    if (minyakMl === null) {
      setError("Volume minyak harus berupa angka 0 atau lebih, misalnya 0,75.");
      return;
    }
    if (botolGr === null) {
      setError("Berat botol harus berupa angka 0 atau lebih, misalnya 1,2.");
      return;
    }
    if (minyakMl <= 0 && botolGr <= 0) {
      setError("Isi minimal salah satu: minyak jelantah atau botol plastik.");
      return;
    }
    if (minyakMl > 200_000 || botolGr > 200_000) {
      setError("Maksimal 200 liter minyak atau 200 kg botol per setoran.");
      return;
    }
    if (!formHouseholdId) {
      setError("Pilih rumah penyetor terlebih dahulu.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await actions.addDeposit({
        date,
        minyakMl,
        botolGr,
        householdId: formHouseholdId,
        note: note.trim() || undefined,
      });
      push("success", "Setoran tercatat dan langsung masuk tabungan limbah.");
      setFormOpen(false);
      setMinyakValue("");
      setBotolValue("");
      setNote("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal menyimpan setoran.");
    } finally {
      setSaving(false);
    }
  }

  const saleAmount = useMemo(() => {
    const qty = Number(saleQty.trim().replace(",", ".") || 0);
    if (!Number.isFinite(qty) || qty <= 0) return 0;
    const price = saleType === "minyak" ? settings.minyakPerLiter : settings.botolPerKg;
    return Math.round(qty * price);
  }, [saleQty, saleType, settings]);

  async function submitSale(event: FormEvent) {
    event.preventDefault();
    const qty = Number(saleQty.trim().replace(",", ".") || 0);
    if (!Number.isFinite(qty) || qty <= 0) {
      setSaleError("Isi jumlah yang dijual dengan angka lebih dari nol, misalnya 1,2.");
      return;
    }
    if (saleAmount <= 0) {
      setSaleError("Nominal belum terbentuk. Periksa harga di Setelan.");
      return;
    }
    setSelling(true);
    setSaleError(null);
    try {
      await actions.recordWasteSale({
        date: saleDate,
        minyakMl: saleType === "minyak" ? Math.round(qty * 1000) : 0,
        botolGr: saleType === "botol" ? Math.round(qty * 1000) : 0,
        amount: saleAmount,
        note: saleNote.trim() || undefined,
      });
      push("success", "Penjualan limbah dibukukan sebagai pemasukan kas.");
      setSaleOpen(false);
      setSaleQty("");
      setSaleNote("");
    } catch (caught) {
      setSaleError(caught instanceof Error ? caught.message : "Gagal mencatat penjualan.");
    } finally {
      setSelling(false);
    }
  }

  function openDepositForm() {
    // Pengurus mencatat setoran milik warga lain, jadi rumah penyetor dipilih
    // sadar; rumah sendiri hanya terisi otomatis di mode warga.
    setFormHouseholdId(isAdmin ? "" : (user?.householdId ?? sortedHouseholds[0]?.id ?? ""));
    setDate(todayISO());
    setMinyakValue("");
    setMinyakUnit("ml");
    setBotolValue("");
    setBotolUnit("gr");
    setNote("");
    setError(null);
    setFormOpen(true);
  }

  // Deep link dari Beranda: "Setor limbah" datang sebagai ?setor=1.
  const [params, setParams] = useSearchParams();
  const depositRequested = params.get("setor") === "1";

  useEffect(() => {
    if (!depositRequested) return;
    if (isAdmin || user?.householdId) openDepositForm();
    const next = new URLSearchParams(params);
    next.delete("setor");
    setParams(next, { replace: true });
    // Flag hanya dibaca sekali; parameter dibersihkan agar muat ulang tidak membuka ulang.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [depositRequested]);

  function openSaleForm() {
    setSaleDate(todayISO());
    setSaleType("minyak");
    setSaleQty("");
    setSaleNote("");
    setSaleError(null);
    setSaleOpen(true);
  }

  return (
    <div className="stack">
      {embedded ? (
        <div className="hub-section-head ledger-section-head">
          <div>
            <p className="ledger-kicker">Buku limbah</p>
            <h3>Tabungan limbah</h3>
            <p>Setoran minyak jelantah dan botol plastik langsung tercatat dengan harga terkini.</p>
          </div>
          <Button onClick={openDepositForm}>
            <Plus size={16} /> Catat setoran
          </Button>
        </div>
      ) : (
        <div className="page-head ledger-section-head">
          <div>
            <p className="ledger-kicker">Buku limbah</p>
            <h2 className="page-title">Tabungan minyak & botol</h2>
            <p className="page-desc">
              Catat minyak jelantah (ml/L) dan botol plastik (gr/kg) sekaligus. Nilai dihitung
              otomatis dari harga yang ditetapkan pengurus.
            </p>
          </div>
          <div className="page-head-actions">
            {isAdmin ? (
              <Button variant="secondary" onClick={openSaleForm}>
                <ShoppingBag size={16} /> Jual limbah
              </Button>
            ) : null}
            <Button onClick={openDepositForm}>
              <Plus size={16} /> Catat setoran
            </Button>
          </div>
        </div>
      )}

      <div className="price-strip">
        <div className="price-item">
          <span className="price-icon price-icon-oil">
            <Droplets size={17} />
          </span>
          <span>
            <small>Harga minyak jelantah</small>
            <strong>{formatRupiah(settings.minyakPerLiter)} / liter</strong>
          </span>
        </div>
        <div className="price-item">
          <span className="price-icon price-icon-bottle">
            <Package size={17} />
          </span>
          <span>
            <small>Harga botol plastik</small>
            <strong>{formatRupiah(settings.botolPerKg)} / kg</strong>
          </span>
        </div>
        {isAdmin ? (
          <Link to="/setelan" className="price-edit">
            <Settings2 size={14} /> Ubah harga
          </Link>
        ) : null}
      </div>

      <div className="stat-row limbah-summary" role="group" aria-label="Ringkasan limbah warga">
        <article className="stat-card limbah-value">
          <span className="stat-icon">
            <Wallet size={18} />
          </span>
          <p className="stat-label">{isAdmin ? "Nilai tabungan limbah" : "Nilai setoran Anda"}</p>
          <p className="stat-value">{formatRupiah(scopeSummary.value)}</p>
          <p className="stat-foot">{scopeSummary.verifiedCount} setoran terverifikasi</p>
        </article>
        <article className="stat-card limbah-materials">
          <div className="limbah-materials-head">
            <p className="stat-label">Material bulan ini</p>
            <span className="limbah-scope">{isAdmin ? "Cluster" : "Rumah Anda"}</span>
          </div>
          <div className="limbah-material">
            <span className="limbah-material-icon is-oil">
              <Droplets size={15} />
            </span>
            <span className="limbah-material-body">
              <span className="limbah-material-top">
                <span className="limbah-material-name">Minyak jelantah</span>
                <span className="limbah-material-amount">
                  <strong>{formatVolume(monthSummary.minyakMl)}</strong>
                  <small>
                    dari {isAdmin ? "total" : "cluster"} {formatVolume(compareSummary.minyakMl)}
                  </small>
                </span>
              </span>
              <span className="limbah-material-track">
                <i className="limbah-bar is-oil" style={{ width: `${oilShare}%` }} />
              </span>
            </span>
          </div>
          <div className="limbah-material">
            <span className="limbah-material-icon is-bottle">
              <Package size={15} />
            </span>
            <span className="limbah-material-body">
              <span className="limbah-material-top">
                <span className="limbah-material-name">Botol plastik</span>
                <span className="limbah-material-amount">
                  <strong>{formatMass(monthSummary.botolGr)}</strong>
                  <small>
                    dari {isAdmin ? "total" : "cluster"} {formatMass(compareSummary.botolGr)}
                  </small>
                </span>
              </span>
              <span className="limbah-material-track">
                <i className="limbah-bar is-bottle" style={{ width: `${bottleShare}%` }} />
              </span>
            </span>
          </div>
        </article>
        <article className="stat-card limbah-rank">
          <span className="stat-icon stat-icon-slate">
            <Trophy size={18} />
          </span>
          <p className="stat-label">{isAdmin ? "Rumah terdata" : "Peringkat Anda"}</p>
          <p className="stat-value">
            {isAdmin ? `${households.length} rumah` : myRank ? `#${myRank}` : "—"}
          </p>
          <p className="stat-foot">
            {isAdmin
              ? `${allSummary.verifiedCount} setoran tercatat`
              : myRank
                ? `dari ${leaderboard.length} rumah`
                : "Belum ada setoran"}
          </p>
        </article>
      </div>

      <div className="limbah-grid">
        <Card material="kertas">
          <CardHead
            title={isAdmin ? "Setoran warga" : "Setoran rumah saya"}
            subtitle={
              isAdmin
                ? `${visibleDeposits.length} setoran · total nilai ${formatRupiah(allSummary.value)}`
                : `${visibleDeposits.length} setoran · ${formatRupiah(mySummary.value)}`
            }
            action={
              isAdmin ? (
                <Button variant="secondary" size="sm" onClick={openSaleForm}>
                  <ShoppingBag size={14} /> Jual limbah
                </Button>
              ) : undefined
            }
          />
          <div className="card-body flush">
            {visibleDeposits.length === 0 ? (
              <EmptyState
                icon={<Recycle size={22} />}
                title="Belum ada setoran"
                description="Catat setoran pertama setelah menimbang limbah di rumah."
                action={
                  <Button size="sm" onClick={openDepositForm}>
                    <Plus size={15} /> Catat setoran
                  </Button>
                }
              />
            ) : isAdmin ? (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th scope="col">Tanggal</th>
                      <th scope="col">Rumah</th>
                      <th scope="col">Minyak</th>
                      <th scope="col">Botol</th>
                      <th scope="col">Nilai</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleDeposits.map((deposit) => (
                      <tr key={deposit.id}>
                        <td data-label="Tanggal" className="cell-muted nowrap">
                          {formatDate(deposit.date)}
                        </td>
                        <td data-label="Rumah">
                          <span className="cell-strong">{deposit.householdLabel}</span>
                          <span className="cell-sub">Dicatat {deposit.recordedByName}</span>
                          {deposit.note ? <span className="cell-sub">{deposit.note}</span> : null}
                        </td>
                        <td data-label="Minyak">
                          <span className="cell-strong">
                            {deposit.minyakMl > 0 ? formatVolume(deposit.minyakMl) : "—"}
                          </span>
                        </td>
                        <td data-label="Botol">
                          <span className="cell-strong">
                            {deposit.botolGr > 0 ? formatMass(deposit.botolGr) : "—"}
                          </span>
                        </td>
                        <td data-label="Nilai" className="cell-strong nowrap">
                          {formatRupiah(depositValue(deposit, settings))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <ul className="deposit-list">
                {visibleDeposits.map((deposit) => {
                  const parts = [
                    deposit.minyakMl > 0 ? `${formatVolume(deposit.minyakMl)} minyak` : null,
                    deposit.botolGr > 0 ? `${formatMass(deposit.botolGr)} botol` : null,
                  ].filter(Boolean);
                  return (
                    <li key={deposit.id}>
                      <span className="deposit-main">
                        <strong>{parts.join(" · ") || "Tanpa material"}</strong>
                        <small>
                          {formatDate(deposit.date)}
                          {deposit.note ? ` · ${deposit.note}` : ""}
                        </small>
                      </span>
                      <span className="deposit-amount">
                        {formatRupiah(depositValue(deposit, settings))}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Card>

        <div className="stack">
          <Card material="kertas">
            <CardHead
              title="Peringkat rumah"
              subtitle="Hanya nomor rumah"
              action={<Trophy size={18} className="card-head-icon" />}
            />
            <div className="card-body">
              {leaderboard.length === 0 ? (
                <EmptyState
                  icon={<Trophy size={20} />}
                  title="Belum ada peringkat"
                  description="Peringkat muncul setelah rumah pertama menyetor."
                />
              ) : (
                <ol className="rank-list">
                  {topEntries.map((entry, index) => {
                    const mine = entry.householdId === user?.householdId;
                    return (
                      <li key={entry.householdId} className={mine ? "is-mine" : ""}>
                        <span className={`rank-badge rank-${index + 1}`}>
                          {index === 0 ? <Crown size={15} /> : index + 1}
                        </span>
                        <span className="rank-text">
                          <strong>{entry.address}</strong>
                        </span>
                        <span className="rank-weight">
                          {entry.minyakLiter.toLocaleString("id-ID")} L ·{" "}
                          {entry.botolKg.toLocaleString("id-ID")} kg
                        </span>
                      </li>
                    );
                  })}
                </ol>
              )}
              {myRank && myRank > 5 ? (
                <p className="rank-foot">
                  Rumah Anda di peringkat <strong>#{myRank}</strong>.
                </p>
              ) : null}
              <p className="card-note">
                Peringkat dihitung dari nilai setoran memakai harga pengurus, sehingga minyak
                dan botol bisa dibandingkan adil. Nama pemilik tidak ditampilkan.
              </p>
            </div>
          </Card>

          <Card material="kertas">
            <CardHead title="Cara kerja" subtitle="Tanpa penjemputan, tanpa poin" />
            <div className="card-body">
              <ul className="principle-list">
                <li>
                  <Home size={16} />
                  <div>
                    <strong>Setor dari rumah</strong>
                    <p>Isi volume minyak dan berat botol; nilainya langsung masuk tabungan.</p>
                  </div>
                </li>
                <li>
                  <Scale size={16} />
                  <div>
                    <strong>Bawa ke bank sampah</strong>
                    <p>Pengurus menimbang ulang bila perlu dan mengelola penyimpanan.</p>
                  </div>
                </li>
                <li>
                  <ShoppingBag size={16} />
                  <div>
                    <strong>Dijual terpusat</strong>
                    <p>
                      Hasil penjualan masuk kas warga dan dapat diperiksa di tab Kas warga.
                    </p>
                  </div>
                </li>
              </ul>
            </div>
          </Card>
        </div>
      </div>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Catat setoran limbah"
        description="Setoran melekat pada rumah. Isi minyak, botol, atau keduanya sekaligus."
        footer={
          <>
            <Button variant="secondary" onClick={() => setFormOpen(false)} disabled={saving}>
              Batal
            </Button>
            <Button type="submit" form="deposit-form" loading={saving}>
              Simpan setoran
            </Button>
          </>
        }
      >
        <form id="deposit-form" className="form-grid" onSubmit={submit}>
          <Field
            label="Rumah penyetor"
            htmlFor="deposit-household"
            className="span-2"
            hint={
              isAdmin
                ? "Pengurus dapat mencatat setoran untuk rumah mana pun."
                : "Otomatis terisi rumah yang tertaut ke akun Anda."
            }
          >
            <Select
              id="deposit-household"
              required
              value={formHouseholdId}
              disabled={!isAdmin}
              onChange={(event) => setFormHouseholdId(event.target.value)}
            >
              <option value="">Pilih rumah…</option>
              {sortedHouseholds.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.address}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Tanggal setoran" htmlFor="deposit-date" className="span-2">
            <Input
              id="deposit-date"
              type="date"
              required
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </Field>

          <div className="waste-input-group">
            <div className="waste-input-head">
              <span className="waste-dot waste-dot-oil" />
              <strong>Minyak jelantah</strong>
              <small>ml / L</small>
            </div>
            <div className="waste-input-row">
              <Input
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                placeholder="0"
                aria-label="Volume minyak jelantah"
                value={minyakValue}
                onChange={(event) => setMinyakValue(event.target.value)}
              />
              <Select
                aria-label="Satuan minyak"
                value={minyakUnit}
                onChange={(event) => {
                  const next = event.target.value as VolumeUnit;
                  setMinyakValue(convertMeasureValue(minyakValue, minyakUnit, next));
                  setMinyakUnit(next);
                }}
              >
                <option value="ml">ml</option>
                <option value="L">liter</option>
              </Select>
            </div>
            <p className="field-hint">
              {formatRupiah(settings.minyakPerLiter)} per liter ·{" "}
              {minyakValue
                ? formatRupiah(
                    (minyakUnit === "L" ? Number(minyakValue) : Number(minyakValue) / 1000) *
                      settings.minyakPerLiter,
                  )
                : "belum diisi"}
            </p>
          </div>

          <div className="waste-input-group">
            <div className="waste-input-head">
              <span className="waste-dot waste-dot-bottle" />
              <strong>Botol plastik</strong>
              <small>gr / kg</small>
            </div>
            <div className="waste-input-row">
              <Input
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                placeholder="0"
                aria-label="Berat botol plastik"
                value={botolValue}
                onChange={(event) => setBotolValue(event.target.value)}
              />
              <Select
                aria-label="Satuan botol"
                value={botolUnit}
                onChange={(event) => {
                  const next = event.target.value as MassUnit;
                  setBotolValue(convertMeasureValue(botolValue, botolUnit, next));
                  setBotolUnit(next);
                }}
              >
                <option value="gr">gr</option>
                <option value="kg">kg</option>
              </Select>
            </div>
            <p className="field-hint">
              {formatRupiah(settings.botolPerKg)} per kg ·{" "}
              {botolValue
                ? formatRupiah(
                    (botolUnit === "kg" ? Number(botolValue) : Number(botolValue) / 1000) *
                      settings.botolPerKg,
                  )
                : "belum diisi"}
            </p>
          </div>

          <Field label="Catatan (opsional)" htmlFor="deposit-note" className="span-2">
            <Textarea
              id="deposit-note"
              rows={2}
              placeholder="Contoh: minyak disaring, botol sudah dicuci"
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </Field>
          {error ? (
            <p className="form-error span-2" role="alert">
              {error}
            </p>
          ) : null}
        </form>
      </Modal>

      <Modal
        open={saleOpen}
        onClose={() => setSaleOpen(false)}
        title="Jual limbah"
        description="Pilih jenis, isi jumlah, dan nominal terhitung otomatis dari harga pengaturan."
        footer={
          <>
            <Button variant="secondary" onClick={() => setSaleOpen(false)} disabled={selling}>
              Batal
            </Button>
            <Button type="submit" form="sale-form" loading={selling}>
              Simpan penjualan
            </Button>
          </>
        }
      >
        <form id="sale-form" className="form-grid" onSubmit={submitSale}>
          <div className="sale-kind span-2">
            <Segmented
              label="Jenis limbah yang dijual"
              value={saleType}
              onChange={(value) => {
                setSaleType(value);
                setSaleQty("");
              }}
              options={[
                { value: "minyak", label: "Minyak jelantah" },
                { value: "botol", label: "Botol plastik" },
              ]}
            />
          </div>
          <Field label="Tanggal penjualan" htmlFor="sale-date">
            <Input
              id="sale-date"
              type="date"
              required
              value={saleDate}
              onChange={(event) => setSaleDate(event.target.value)}
            />
          </Field>
          <Field
            label={saleType === "minyak" ? "Jumlah minyak (liter)" : "Jumlah botol (kg)"}
            htmlFor="sale-qty"
            hint={
              saleType === "minyak"
                ? `${formatRupiah(settings.minyakPerLiter)} / liter`
                : `${formatRupiah(settings.botolPerKg)} / kg`
            }
          >
            <Input
              id="sale-qty"
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              required
              placeholder="0"
              value={saleQty}
              onChange={(event) => setSaleQty(event.target.value)}
            />
          </Field>
          <div className="sale-summary span-2" aria-live="polite">
            <span>
              {saleQty || 0} {saleType === "minyak" ? "liter" : "kg"} ×{" "}
              {formatRupiah(saleType === "minyak" ? settings.minyakPerLiter : settings.botolPerKg)}
            </span>
            <strong>{formatRupiah(saleAmount)}</strong>
            <small>Nominal masuk kas warga sebagai pemasukan.</small>
          </div>
          <Field label="Catatan (opsional)" htmlFor="sale-note" className="span-2">
            <Input
              id="sale-note"
              placeholder="Contoh: pengepul CV Hijau Jaya, nota #118"
              value={saleNote}
              onChange={(event) => setSaleNote(event.target.value)}
            />
          </Field>
          {saleError ? (
            <p className="form-error span-2" role="alert">
              {saleError}
            </p>
          ) : null}
        </form>
      </Modal>
    </div>
  );
}
