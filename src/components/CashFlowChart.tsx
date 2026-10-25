import type { MonthlyFlow } from "../domain/kas";
import { formatMonthShort, formatRupiah } from "../domain/format";

export function CashFlowChart({ data }: { data: MonthlyFlow[] }) {
  const max = Math.max(1, ...data.flatMap((bucket) => [bucket.masuk, bucket.keluar]));
  const hasData = data.some((bucket) => bucket.masuk > 0 || bucket.keluar > 0);

  return (
    <div className="chart">
      <div className="chart-legend">
        <span>
          <i className="dot dot-in" /> Pemasukan
        </span>
        <span>
          <i className="dot dot-out" /> Pengeluaran
        </span>
      </div>
      <div className="chart-plot" role="img" aria-label="Grafik arus kas enam bulan terakhir">
        {data.map((bucket) => {
          const inHeight = bucket.masuk > 0 ? Math.max(4, (bucket.masuk / max) * 100) : 0;
          const outHeight = bucket.keluar > 0 ? Math.max(4, (bucket.keluar / max) * 100) : 0;
          return (
            <div className="chart-month" key={bucket.key}>
              <div className="chart-bars">
                <div
                  className="chart-bar chart-in"
                  style={{ height: `${inHeight}%` }}
                  title={`Masuk ${formatRupiah(bucket.masuk)}`}
                />
                <div
                  className="chart-bar chart-out"
                  style={{ height: `${outHeight}%` }}
                  title={`Keluar ${formatRupiah(bucket.keluar)}`}
                />
              </div>
              <span className="chart-label">{formatMonthShort(bucket.key)}</span>
            </div>
          );
        })}
        {!hasData ? (
          <p className="chart-empty">Belum ada transaksi pada enam bulan terakhir.</p>
        ) : null}
      </div>
    </div>
  );
}
