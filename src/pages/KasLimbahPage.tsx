import { useSearchParams } from "react-router-dom";
import { ChevronRight, Recycle, Wallet } from "lucide-react";
import { usePortal } from "../app/portal";
import { KasPage } from "./KasPage";
import { LimbahPage } from "./LimbahPage";
import { summarizeKas } from "../domain/kas";
import { formatDate, formatRupiah, todayISO } from "../domain/format";
import { formatMass, formatVolume, summarizeDeposits } from "../domain/waste";

type TabId = "kas" | "limbah";

export function KasLimbahPage() {
  const { kas, deposits, settings } = usePortal();
  const [params, setParams] = useSearchParams();
  const requested = params.get("tab");
  const active: TabId = requested === "limbah" ? "limbah" : "kas";
  const cash = summarizeKas(kas);
  const waste = summarizeDeposits(deposits, settings);

  const tabs = [
    {
      id: "kas" as const,
      label: "Kas warga",
      icon: Wallet,
      description: "Iuran, verifikasi, dan mutasi per rumah",
    },
    {
      id: "limbah" as const,
      label: "Tabungan limbah",
      icon: Recycle,
      description: `${formatVolume(waste.minyakMl)} minyak · ${formatMass(waste.botolGr)} botol`,
    },
  ];

  return (
    <div className="stack ledger-page tabungan-page">
      <section className="ledger-hero">
        <div className="ledger-hero-copy">
          <p className="ledger-eyebrow">
            <span className="ledger-dot" aria-hidden="true" />
            Buku warga · Cluster Camellia
          </p>
          <h2>Kas dan limbah, tercatat per rumah</h2>
          <p className="ledger-lede">
            Iuran dibayar dari portal lalu diverifikasi pengurus. Minyak jelantah dan botol
            plastik dicatat langsung dengan harga yang ditetapkan pengurus.
          </p>
          <p className="ledger-period">Posisi per {formatDate(todayISO())} · seluruh catatan</p>
        </div>
        <dl className="ledger-hero-totals" aria-label="Ringkasan buku warga">
          <div>
            <dt>Saldo kas</dt>
            <dd>{formatRupiah(cash.saldo)}</dd>
            <dd className="ledger-total-note">{cash.count} transaksi terverifikasi</dd>
          </div>
          <div>
            <dt>Tabungan limbah</dt>
            <dd>{formatRupiah(waste.value)}</dd>
            <dd className="ledger-total-note">
              {formatVolume(waste.minyakMl)} minyak · {formatMass(waste.botolGr)} botol
            </dd>
          </div>
        </dl>
      </section>

      <div className="hub-tabs hub-tabs-2 ledger-tabs" role="tablist" aria-label="Jenis tabungan">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active === tab.id}
              className={`hub-tab ${active === tab.id ? "is-active" : ""}`}
              onClick={() => setParams({ tab: tab.id }, { replace: true })}
            >
              <span className="hub-tab-icon">
                <Icon size={18} />
              </span>
              <span className="hub-tab-text">
                <strong>{tab.label}</strong>
                <small>{tab.description}</small>
              </span>
              <ChevronRight className="ledger-tab-chevron" size={16} aria-hidden="true" />
            </button>
          );
        })}
      </div>

      <div className="hub-panel">
        {active === "kas" ? <KasPage embedded /> : <LimbahPage embedded />}
      </div>
    </div>
  );
}
