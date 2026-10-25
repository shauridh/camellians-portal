import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Baby,
  Cake,
  CalendarDays,
  ChevronRight,
  Clock,
  Crown,
  Droplets,
  Home,
  MapPin,
  Newspaper,
  Package,
  Plus,
  Recycle,
  ShieldCheck,
  Trophy,
  UsersRound,
  Vote,
  Wallet,
} from "lucide-react";
import { usePortal } from "../app/portal";
import { Badge, Card, CardHead, DateTile, EmptyState, Progress } from "../components/ui";
import { CashFlowChart } from "../components/CashFlowChart";
import { canManage } from "../domain/access";
import {
  currentPeriod,
  formatPeriodsInText,
  householdMutations,
  monthlyFlow,
  sortByDateDesc,
  summarizeKas,
} from "../domain/kas";
import {
  depositsForMonth,
  formatMass,
  formatVolume,
  rankOf,
  summarizeDeposits,
} from "../domain/waste";
import { isPollOpen, pollStatusLabel, tallyPoll, voteOf } from "../domain/polls";
import {
  birthdaysToday,
  findHousehold,
  householdMembers,
  householdsStats,
  upcomingBirthdays,
} from "../domain/households";
import {
  formatDate,
  formatDateLong,
  formatDateShort,
  formatMonth,
  formatNumber,
  formatRupiah,
  greeting,
  monthKey,
  todayISO,
} from "../domain/format";
import type { KasTransaction } from "../types";

function statusBadge(tx: KasTransaction) {
  if (tx.status === "menunggu") return <Badge tone="warning">Menunggu</Badge>;
  if (tx.status === "ditolak") return <Badge tone="danger">Ditolak</Badge>;
  return <Badge tone="success">Terverifikasi</Badge>;
}

export function Dashboard() {
  const { user, households, kas, deposits, settings, agenda, posts, polls, leaderboard } =
    usePortal();
  const [quickActionsOpen, setQuickActionsOpen] = useState(false);
  const [papanTab, setPapanTab] = useState<"kas" | "limbah">("kas");
  const fabToggleRef = useRef<HTMLButtonElement>(null);
  const isAdmin = canManage(user?.role);
  const today = todayISO();
  const thisMonth = monthKey(today);
  const period = currentPeriod();
  const household = findHousehold(households, user?.householdId);
  const members = householdMembers(household);

  const cash = summarizeKas(kas);
  const monthDeposits = depositsForMonth(deposits, thisMonth).filter(
    (deposit) => deposit.status === "terverifikasi",
  );
  const wasteThisMonth = summarizeDeposits(monthDeposits, settings);
  const houseDeposits = deposits.filter((deposit) => deposit.householdId === household?.id);
  const houseWaste = summarizeDeposits(houseDeposits, settings);
  const houseMonthDeposits = depositsForMonth(houseDeposits, thisMonth).filter(
    (deposit) => deposit.status === "terverifikasi",
  );
  const houseMonthWaste = summarizeDeposits(houseMonthDeposits, settings);
  const allWaste = summarizeDeposits(deposits, settings);
  const rank = rankOf(leaderboard, household?.id);
  const stats = useMemo(() => householdsStats(households), [households]);
  const todaysBirthdays = birthdaysToday(households);
  const weekBirthdays = upcomingBirthdays(households, 7).filter(
    (moment) => moment.daysUntil > 0,
  );
  useEffect(() => {
    if (!quickActionsOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setQuickActionsOpen(false);
      fabToggleRef.current?.focus();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [quickActionsOpen]);

  const myPayments = householdMutations(kas, household?.id);
  const thisMonthPayment = myPayments.find((tx) => tx.period === period);
  const pendingKas = kas.filter((tx) => tx.status === "menunggu");
  const pendingIuran = pendingKas.filter((tx) => tx.category === "Iuran Warga");

  const upcoming = agenda
    .filter((item) => item.date >= today)
    .sort((a, b) => (a.date < b.date ? -1 : 1));
  const activePolls = polls.filter((poll) => isPollOpen(poll));
  const latestPosts = [...posts].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return a.publishedAt < b.publishedAt ? 1 : -1;
  });
  const recentTransactions = sortByDateDesc(kas).slice(0, 4);
  const flow = monthlyFlow(kas, 6);
  const paidHouses = new Set(
    kas
      .filter(
        (tx) =>
          tx.category === "Iuran Warga" &&
          tx.period === period &&
          tx.status === "terverifikasi",
      )
      .map((tx) => tx.householdId)
      .filter(Boolean),
  ).size;

  return (
    <div className="stack home">
      <section className="home-lead">
        <Card material="papan" className="papan-warga">
          <p className="papan-eyebrow">
            <span className="papan-dot" aria-hidden="true" /> Papan warga · Cluster Camellia
          </p>
          <h2 className="papan-title">
            {greeting()}, {user?.name.split(" ")[0] ?? "warga"}.
          </h2>
          <p className="papan-lede">
            Iuran, setoran limbah, dan kabar cluster dalam satu tempat. Setiap pembayaran
            diverifikasi pengurus.
          </p>
          <div className="papan-actions">
            <Link
              to={isAdmin ? "/kas-limbah?tab=kas" : "/kas-limbah?tab=kas&bayar=1"}
              className="papan-btn papan-btn-primary"
            >
              <Wallet size={16} /> {isAdmin ? "Buka kas warga" : "Bayar iuran"}
            </Link>
            <Link to="/kas-limbah?tab=limbah&setor=1" className="papan-btn papan-btn-ghost">
              <Recycle size={15} /> {isAdmin ? "Catat setoran" : "Setor limbah"}{" "}
              <ArrowRight size={15} />
            </Link>
          </div>
          <div className="papan-summary">
            <div className="papan-summary-tabs" role="group" aria-label="Ringkasan papan warga">
              <button
                type="button"
                className="papan-summary-tab"
                aria-pressed={papanTab === "kas"}
                onClick={() => setPapanTab("kas")}
              >
                Saldo kas
              </button>
              <button
                type="button"
                className="papan-summary-tab"
                aria-pressed={papanTab === "limbah"}
                onClick={() => setPapanTab("limbah")}
              >
                Rekap limbah
              </button>
            </div>
            {papanTab === "kas" ? (
              <Link
                key="kas"
                to="/kas-limbah?tab=kas"
                className="papan-summary-panel"
              >
                <span className="papan-summary-head">
                  <span className="papan-summary-label">
                    <Wallet size={13} /> Saldo kas warga
                  </span>
                  <ChevronRight size={16} />
                </span>
                <strong className="papan-summary-value">{formatRupiah(cash.saldo)}</strong>
                <span className="papan-summary-flow">
                  <span>
                    <ArrowDownLeft size={12} /> Masuk {formatRupiah(cash.masuk)}
                  </span>
                  <span>
                    <ArrowUpRight size={12} /> Keluar {formatRupiah(cash.keluar)}
                  </span>
                </span>
              </Link>
            ) : (
              <Link
                key="limbah"
                to="/kas-limbah?tab=limbah"
                className="papan-summary-panel"
              >
                <span className="papan-summary-head">
                  <span className="papan-summary-label">
                    <Recycle size={13} /> Rekap limbah {isAdmin ? "cluster" : "rumah"}
                  </span>
                  <ChevronRight size={16} />
                </span>
                <span className="papan-waste-split">
                  <span className="papan-waste-cell">
                    <Droplets size={14} />
                    <span>
                      <strong>
                        {formatVolume(
                          isAdmin ? wasteThisMonth.minyakMl : houseMonthWaste.minyakMl,
                        )}
                      </strong>
                      <small>minyak jelantah</small>
                    </span>
                  </span>
                  <span className="papan-waste-cell">
                    <Package size={14} />
                    <span>
                      <strong>
                        {formatMass(isAdmin ? wasteThisMonth.botolGr : houseMonthWaste.botolGr)}
                      </strong>
                      <small>botol plastik</small>
                    </span>
                  </span>
                </span>
                <span className="papan-summary-foot">
                  <span>Nilai setoran</span>
                  <strong>
                    {formatRupiah(isAdmin ? wasteThisMonth.value : houseMonthWaste.value)}
                  </strong>
                </span>
              </Link>
            )}
          </div>
          <div className="papan-meta">
            <span>
              <Home size={14} />{" "}
              {household?.address ?? (isAdmin ? "Pengurus Cluster Camellia" : "Rumah belum tertaut")}
            </span>
            {household ? (
              <span>
                <UsersRound size={14} /> {formatNumber(members.length)} anggota keluarga
              </span>
            ) : null}
            <span>
              <Trophy size={14} /> Peringkat limbah {rank ? `#${rank}` : "—"}
            </span>
          </div>
        </Card>

        <Card
          as="article"
          material="kertas"
          className="saldo-card"
          aria-labelledby="saldo-title"
        >
          <div className="saldo-head">
            <h2 id="saldo-title" className="saldo-label">
              <Wallet size={15} /> Saldo kas warga
            </h2>
            <Badge tone="success">Terbuka</Badge>
          </div>
          <strong className="saldo-value">{formatRupiah(cash.saldo)}</strong>
          <p className="saldo-note">
            Dari {formatNumber(cash.count)} transaksi terverifikasi · kas bersama warga
          </p>
          <div className="saldo-flow">
            <span>
              <ArrowDownLeft size={14} />
              <small>Masuk</small>
              <strong>{formatRupiah(cash.masuk)}</strong>
            </span>
            <span>
              <ArrowUpRight size={14} />
              <small>Keluar</small>
              <strong>{formatRupiah(cash.keluar)}</strong>
            </span>
          </div>
          <Link to="/kas-limbah?tab=limbah" className="saldo-waste">
            <span className="saldo-waste-icon">
              <Recycle size={16} />
            </span>
            <span className="saldo-waste-text">
              <small>{household ? "Nilai limbah rumah" : "Nilai limbah warga"}</small>
              <strong>{formatRupiah(household ? houseWaste.value : allWaste.value)}</strong>
            </span>
            {rank ? <span className="saldo-rank">#{rank}</span> : null}
            <ChevronRight size={15} className="saldo-waste-arrow" />
          </Link>
          <div className="saldo-foot">
            <Link to="/kas-limbah?tab=kas">Rincian kas</Link>
            <Link to="/kas-limbah?tab=limbah">
              {isAdmin ? "Rincian limbah" : "Setor limbah"} <ArrowRight size={14} />
            </Link>
          </div>
        </Card>
      </section>

      <section className="today-strip home-desktop-widget" aria-labelledby="today-title">
        <div className="today-stamp">
          <h2 id="today-title" className="today-eyebrow">
            Hari ini
          </h2>
          <p>{formatDateLong(today)}</p>
        </div>
        <div className="today-list">
          <Link to="/kas-limbah?tab=kas" className="today-item">
            <span className="today-icon">
              <Wallet size={17} />
            </span>
            <span className="today-copy">
              <small>Iuran {formatMonth(period)}</small>
              <strong>
                {isAdmin
                  ? `${paidHouses} dari ${households.length} rumah lunas`
                  : thisMonthPayment
                    ? thisMonthPayment.status === "terverifikasi"
                      ? "Lunas"
                      : thisMonthPayment.status === "menunggu"
                        ? "Menunggu verifikasi"
                        : "Perlu bayar ulang"
                    : "Belum dibayar"}
              </strong>
            </span>
            <span className="today-tail">
              {isAdmin
                ? `${formatNumber(pendingIuran.length)} iuran menunggu`
                : formatRupiah(settings.kasNominal)}
              <ChevronRight size={14} />
            </span>
          </Link>

          <Link to="/kas-limbah?tab=limbah" className="today-item">
            <span className="today-icon today-icon-leaf">
              <Droplets size={17} />
            </span>
            <span className="today-copy">
              <small>Limbah bulan ini</small>
              <strong>
                {formatVolume(
                  isAdmin ? wasteThisMonth.minyakMl : houseMonthWaste.minyakMl,
                )}{" "}
                minyak ·{" "}
                {formatMass(isAdmin ? wasteThisMonth.botolGr : houseMonthWaste.botolGr)} botol
              </strong>
            </span>
            <span className="today-tail">
              {formatRupiah(isAdmin ? wasteThisMonth.value : houseMonthWaste.value)}
              <ChevronRight size={14} />
            </span>
          </Link>

          <Link to="/kabar?tab=agenda" className="today-item">
            <span className="today-icon today-icon-amber">
              <CalendarDays size={17} />
            </span>
            <span className="today-copy">
              <small>Agenda terdekat</small>
              <strong>{upcoming[0]?.title ?? "Belum ada agenda baru"}</strong>
            </span>
            <span className="today-tail">
              {upcoming[0] ? formatDateShort(upcoming[0].date) : "—"}
              <ChevronRight size={14} />
            </span>
          </Link>
        </div>
      </section>

      {isAdmin && pendingIuran.length > 0 ? (
        <section className="attention-strip" role="status">
          <span className="attention-icon">
            <ShieldCheck size={20} />
          </span>
          <div className="attention-copy">
            <strong>Menunggu verifikasi pengurus</strong>
            <p>{pendingIuran.length} pembayaran iuran belum diverifikasi.</p>
          </div>
          <div className="attention-actions">
            <Link to="/kas-limbah?tab=kas" className="hero-btn hero-btn-ghost">
              Iuran <span className="attention-count">{pendingIuran.length}</span>
            </Link>
          </div>
        </section>
      ) : null}

      {!isAdmin && household && thisMonthPayment?.status !== "terverifikasi" ? (
        <section className={`payment-banner ${thisMonthPayment?.status ?? "belum"}`}>
          <span className="payment-banner-icon">
            <Wallet size={20} />
          </span>
          <div className="payment-banner-copy">
            <strong>
              Iuran {formatMonth(period)}:{" "}
              {thisMonthPayment
                ? thisMonthPayment.status === "menunggu"
                  ? "menunggu verifikasi"
                  : "ditolak, silakan bayar ulang"
                : "belum dibayar"}
            </strong>
            <p>
              Nominal iuran {formatRupiah(settings.kasNominal)} per bulan. Pembayaran hanya
              terlihat oleh rumah Anda dan pengurus.
            </p>
          </div>
          {!thisMonthPayment || thisMonthPayment.status === "ditolak" ? (
            <Link to="/kas-limbah?tab=kas&bayar=1" className="btn btn-primary btn-sm">
              Bayar sekarang
            </Link>
          ) : (
            <Link to="/kas-limbah?tab=kas" className="btn btn-secondary btn-sm">
              Lihat mutasi
            </Link>
          )}
        </section>
      ) : null}

      {todaysBirthdays.length > 0 ? (
        <section className="birthday-banner" role="status">
          <span className="birthday-banner-icon">
            <Cake size={22} />
          </span>
          <div className="birthday-banner-copy">
            <p className="birthday-banner-title">
              🎉 Selamat ulang tahun, {todaysBirthdays.map((entry) => entry.name).join(", ")}!
            </p>
            <p>
              {todaysBirthdays.map((entry) => `${entry.name} (${entry.address})`).join(" · ")}.
              Warga Cluster Camellia mengucapkan semoga sehat dan bahagia selalu.
            </p>
          </div>
          <span className="birthday-confetti" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
        </section>
      ) : null}

      {isAdmin ? (
        <Card material="kertas" className="admin-demography">
          <CardHead
            title="Data kependudukan cluster"
            subtitle="Rekap otomatis dari direktori rumah dan tanggal lahir anggota"
            action={
              <Link to="/warga" className="link-more">
                Kelola direktori <ChevronRight size={14} />
              </Link>
            }
          />
          <div className="card-body">
            {stats.households === 0 ? (
              <p className="admin-empty-note">
                <Home size={15} />
                <span>
                  Belum ada rumah terdata, jadi rekap kependudukan masih kosong.{" "}
                  <Link to="/warga">Tambah rumah pertama</Link> di direktori.
                </span>
              </p>
            ) : (
              <div className="demo-mini-grid">
                <div className="demo-mini">
                  <span className="demo-mini-icon demo-teal">
                    <Home size={17} />
                  </span>
                  <div>
                    <strong>{formatNumber(stats.households)}</strong>
                    <small>Rumah terdata</small>
                  </div>
                </div>
                <div className="demo-mini">
                  <span className="demo-mini-icon demo-blue">
                    <UsersRound size={17} />
                  </span>
                  <div>
                    <strong>{formatNumber(stats.members)}</strong>
                    <small>
                      {formatNumber(stats.male)} L · {formatNumber(stats.female)} P
                    </small>
                  </div>
                </div>
                <div className="demo-mini">
                  <span className="demo-mini-icon demo-amber">
                    <Baby size={17} />
                  </span>
                  <div>
                    <strong>{formatNumber(stats.children)}</strong>
                    <small>Anak &lt;18 th</small>
                  </div>
                </div>
                <div className="demo-mini">
                  <span className="demo-mini-icon demo-indigo">
                    <UsersRound size={17} />
                  </span>
                  <div>
                    <strong>{formatNumber(stats.adults)}</strong>
                    <small>Dewasa 18–59</small>
                  </div>
                </div>
                <div className="demo-mini">
                  <span className="demo-mini-icon demo-rose">
                    <ShieldCheck size={17} />
                  </span>
                  <div>
                    <strong>{formatNumber(stats.seniors)}</strong>
                    <small>Lansia 60+</small>
                  </div>
                </div>
                <div className="demo-mini">
                  <span className="demo-mini-icon demo-slate">
                    <UsersRound size={17} />
                  </span>
                  <div>
                    <strong>{formatNumber(stats.members / stats.households, 1)}</strong>
                    <small>warga / rumah</small>
                  </div>
                </div>
              </div>
            )}
            {weekBirthdays.length > 0 ? (
              <p className="admin-birthday-note">
                <Cake size={15} /> {weekBirthdays.length} ulang tahun pekan ini ·{" "}
                {weekBirthdays
                  .slice(0, 3)
                  .map((moment) => `${moment.member.name.split(" ")[0]} (${moment.daysUntil} hari)`)
                  .join(", ")}
              </p>
            ) : null}
          </div>
        </Card>
      ) : null}

      <div className="dash-grid">
        <div className="ledger-page ledger-embed home-desktop-widget">
          <Card material="kertas" className="dash-span-2">
            <CardHead
              title="Arus kas enam bulan"
              subtitle="Pemasukan dan pengeluaran kas"
              action={
                <Link to="/kas-limbah?tab=kas" className="link-more">
                  Semua kas <ChevronRight size={14} />
                </Link>
              }
            />
            <div className="card-body">
              <CashFlowChart data={flow} />
              <div className="trust-strip">
                <ShieldCheck size={16} />
                <p>
                  Iuran selalu tercatat atas nama rumah dan bisa diperiksa kapan saja lewat
                  rincian kas.
                </p>
              </div>
            </div>
          </Card>
        </div>

        <Card material="kertas" className="home-desktop-widget">
          <CardHead
            title="Peringkat rumah"
            subtitle="Nilai setoran limbah"
            action={
              <Link to="/kas-limbah?tab=limbah" className="link-more">
                Semua <ChevronRight size={14} />
              </Link>
            }
          />
          <div className="card-body">
            {leaderboard.length === 0 ? (
              <EmptyState
                icon={<Trophy size={20} />}
                title="Belum ada peringkat"
                description="Peringkat muncul setelah setoran pertama tercatat."
              />
            ) : (
              <ol className="rank-list">
                {leaderboard.slice(0, 3).map((entry, index) => (
                  <li
                    key={entry.householdId}
                    className={entry.householdId === household?.id ? "is-mine" : ""}
                  >
                    <span className={`rank-badge rank-${index + 1}`}>
                      {index === 0 ? <Crown size={15} /> : index + 1}
                    </span>
                    <span className="rank-text">
                      <strong>{entry.address}</strong>
                      <small>
                        {entry.minyakLiter.toLocaleString("id-ID")} L minyak ·{" "}
                        {entry.botolKg.toLocaleString("id-ID")} kg botol
                      </small>
                    </span>
                    <span className="rank-weight">{formatRupiah(entry.totalValue)}</span>
                  </li>
                ))}
              </ol>
            )}
            <Link to="/kas-limbah?tab=limbah" className="link-more rank-foot-link">
              Lihat klasemen lengkap <ChevronRight size={14} />
            </Link>
          </div>
        </Card>

        <div className="ledger-page ledger-embed home-desktop-widget">
          <Card material="kertas" className="dash-span-3">
            <CardHead
              title="Transaksi terbaru"
              subtitle="Kas yang dapat diperiksa kapan saja"
              action={
                <Link to="/kas-limbah?tab=kas" className="link-more">
                  Lihat semua <ChevronRight size={14} />
                </Link>
              }
            />
            <div className="card-body flush">
              {recentTransactions.length === 0 ? (
                <EmptyState
                  icon={<ShieldCheck size={20} />}
                  title="Kas masih kosong"
                  description="Belum ada transaksi yang dicatat pengurus."
                />
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th scope="col">Tanggal</th>
                        <th scope="col">Keterangan</th>
                        <th scope="col">Status</th>
                        <th scope="col" className="num">
                          Nominal
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentTransactions.map((tx) => (
                        <tr key={tx.id}>
                          <td data-label="Tanggal" className="cell-muted">
                            {formatDate(tx.date)}
                          </td>
                          <td data-label="Keterangan">
                            <span
                              className="cell-strong"
                              title={formatPeriodsInText(tx.description)}
                            >
                              {formatPeriodsInText(tx.description)}
                            </span>
                            <span
                              className="cell-sub"
                              title={`${tx.category}${tx.householdLabel ? ` · ${tx.householdLabel}` : ""}`}
                            >
                              {tx.category}
                              {tx.householdLabel ? (
                                <span className="cell-house"> · {tx.householdLabel}</span>
                              ) : null}
                            </span>
                          </td>
                          <td data-label="Status">{statusBadge(tx)}</td>
                          <td data-label="Nominal" className="num">
                            <span className={tx.kind === "masuk" ? "amount-in" : "amount-out"}>
                              {tx.kind === "masuk" ? "+" : "−"}
                              {formatRupiah(tx.amount)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </Card>
        </div>

        <Card material="kertas">
          <CardHead
            title="Kabar terbaru"
            action={
              <Link to="/kabar?tab=informasi" className="link-more">
                Semua <ChevronRight size={14} />
              </Link>
            }
          />
          <div className="card-body">
            {latestPosts.length === 0 ? (
              <EmptyState
                icon={<Newspaper size={20} />}
                title="Belum ada informasi"
                description="Pengumuman baru akan tampil di sini."
              />
            ) : (
              <ul className="mini-news">
                {latestPosts.slice(0, 2).map((post) => (
                  <li key={post.id}>
                    <Badge tone={post.pinned ? "brand" : "neutral"}>{post.category}</Badge>
                    <Link to="/kabar?tab=informasi">{post.title}</Link>
                    <p>
                      {formatDateShort(post.publishedAt)} · {post.author}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>

        <Card material="kertas">
          <CardHead
            title="Agenda mendatang"
            action={
              <Link to="/kabar?tab=agenda" className="link-more">
                Semua <ChevronRight size={14} />
              </Link>
            }
          />
          <div className="card-body">
            {upcoming.length === 0 ? (
              <EmptyState
                icon={<CalendarDays size={20} />}
                title="Belum ada agenda"
                description="Pengurus belum menjadwalkan kegiatan baru."
              />
            ) : (
              <ul className="mini-agenda">
                {upcoming.slice(0, 3).map((item) => (
                  <li key={item.id}>
                    <DateTile date={item.date} />
                    <div className="mini-agenda-text">
                      <Link to="/kabar?tab=agenda">{item.title}</Link>
                      <p>
                        <Clock size={13} /> {item.startTime}–{item.endTime}
                      </p>
                      <p>
                        <MapPin size={13} /> {item.location}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>

        <Card material="kertas">
          <CardHead
            title="Suara warga"
            subtitle="Poling aktif dan hasil terakhir"
            action={
              <Link to="/kabar?tab=poling" className="link-more">
                Semua <ChevronRight size={14} />
              </Link>
            }
          />
          <div className="card-body">
            {polls.length === 0 ? (
              <EmptyState
                icon={<Vote size={20} />}
                title="Belum ada poling"
                description="Poling akan tampil setelah pengurus membuatnya."
              />
            ) : (
              <div className="mini-polls">
                {[...activePolls, ...polls.filter((poll) => !isPollOpen(poll))]
                  .slice(0, 2)
                  .map((poll) => {
                    const tally = tallyPoll(poll);
                    const leading = poll.options.find(
                      (option) => option.id === tally.leadingOptionId,
                    );
                    const chosen = voteOf(poll, user?.id);
                    const share =
                      leading && tally.total > 0 ? tally.counts[leading.id] / tally.total : 0;
                    return (
                      <div key={poll.id} className="mini-poll">
                        <div className="mini-poll-head">
                          <Badge tone={isPollOpen(poll) ? "success" : "neutral"}>
                            {pollStatusLabel(poll)}
                          </Badge>
                          <span>{tally.total} suara</span>
                        </div>
                        <p className="mini-poll-q">{poll.question}</p>
                        {leading ? (
                          <>
                            <Progress value={share} label={`Perolehan ${leading.label}`} />
                            <p className="mini-poll-foot">
                              {leading.label} · {Math.round(share * 100)}%
                              {chosen ? " · Anda sudah memilih" : " · Belum memilih"}
                            </p>
                          </>
                        ) : null}
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </Card>
      </div>

      {weekBirthdays.length > 0 && todaysBirthdays.length === 0 ? (
        <section className="birthday-strip">
          <Cake size={16} />
          <p>
            Pekan ini ada yang berulang tahun:{" "}
            <strong>
              {weekBirthdays
                .slice(0, 3)
                .map((moment) => `${moment.member.name} (${moment.household.address})`)
                .join(", ")}
            </strong>
            . Ucapan otomatis tampil di beranda pada hari-H.
          </p>
        </section>
      ) : null}

      <p className="footnote">
        <Cake size={14} />
        Data usia dihitung otomatis dari tanggal lahir anggota rumah. Kategori: anak &lt;18,
        dewasa 18–59, lansia 60+. {stats.members > 0 ? `${stats.members} warga terdata saat ini.` : ""}
      </p>

      <p className="footnote">
        <Recycle size={14} />
        Setoran limbah ditimbang di rumah, langsung tercatat, lalu dijual secara manual.
        Hasilnya dibukukan ke kas warga.
      </p>

      <nav className={`home-fab ${quickActionsOpen ? "is-open" : ""}`} aria-label="Aksi cepat warga">
        <button
          ref={fabToggleRef}
          type="button"
          className="home-fab-toggle"
          aria-expanded={quickActionsOpen}
          aria-controls="home-quick-actions"
          aria-label={quickActionsOpen ? "Tutup aksi cepat" : "Buka aksi cepat"}
          onClick={() => setQuickActionsOpen((open) => !open)}
        >
          <Plus size={22} />
        </button>
        {quickActionsOpen ? (
          <div className="home-fab-actions" id="home-quick-actions">
            <Link
              to={isAdmin ? "/kas-limbah?tab=kas" : "/kas-limbah?tab=kas&bayar=1"}
              className="home-fab-btn home-fab-primary"
            >
              <Wallet size={16} /> {isAdmin ? "Kas warga" : "Bayar iuran"}
            </Link>
            <Link to="/kas-limbah?tab=limbah&setor=1" className="home-fab-btn home-fab-secondary">
              <Recycle size={15} /> {isAdmin ? "Catat setoran" : "Setor limbah"}
            </Link>
          </div>
        ) : null}
      </nav>

    </div>
  );
}
