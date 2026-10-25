import { useState } from "react";
import { Home, Recycle, ShieldCheck, Sparkles, UserRound, Vote, Wallet } from "lucide-react";
import { usePortal } from "./portal";
import { Button } from "../components/ui";
import { OfflineNotice } from "../components/OfflineNotice";
import { CamelliaGlyph } from "../components/BrandMark";
import { Portals } from "./login-copy";
import type { Role } from "../types";

const HIGHLIGHTS = [
  { icon: Wallet, text: "Kas warga terbuka: iuran, penjualan limbah, dan bukti transaksi." },
  { icon: Recycle, text: "Setor minyak jelantah dan botol plastik dalam satu formulir." },
  { icon: Vote, text: "Poling warga untuk keputusan bersama yang tercatat." },
];

export function LoginScreen() {
  const { mode, actions } = usePortal();
  const [busy, setBusy] = useState<Role | null>(null);

  function enter(role: Role) {
    setBusy(role);
    actions.signInAs(role);
    setBusy(null);
  }

  return (
    <main className="login-page">
      <section className="login-visual">
        <div className="login-visual-inner">
          <div className="login-brand">
            <CamelliaGlyph size={24} />
            <span>Camellians</span>
          </div>
          <h1>Satu tempat untuk kas, limbah, dan data keluarga.</h1>
          <p className="login-lede">{Portals.lede}</p>
          <ul className="login-highlights">
            {HIGHLIGHTS.map((item) => (
              <li key={item.text}>
                <item.icon size={18} />
                <span>{item.text}</span>
              </li>
            ))}
          </ul>
          <div className="login-signal">
            <span className="signal-dots">
              <span />
              <span />
              <span />
            </span>
            <span>Dipakai pengurus dan warga Cluster Camellia</span>
          </div>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <OfflineNotice mode={mode} />
          <div className="login-card-head">
            <span className="login-badge">
              <Sparkles size={13} /> {mode === "preview" ? "Mode Preview Aktif" : "Camellians"}
            </span>
            <h2>Masuk ke portal</h2>
            <p>
              {mode === "preview"
                ? "Pilih peran untuk mencoba seluruh alur. Data contoh disimpan di memori dan kembali seperti semula saat halaman dimuat ulang."
                : "Gunakan akun warga Anda untuk mengakses layanan cluster."}
            </p>
          </div>

          {mode === "preview" ? (
            <div className="login-actions">
              <button
                type="button"
                className="role-card"
                onClick={() => enter("warga")}
                disabled={busy !== null}
              >
                <span className="role-icon">
                  <UserRound size={20} />
                </span>
                <span className="role-text">
                  <strong>Masuk sebagai warga</strong>
                  <small>Bayar iuran, setor limbah, kelola data keluarga</small>
                </span>
                <span className="role-arrow">→</span>
              </button>
              <button
                type="button"
                className="role-card"
                onClick={() => enter("admin")}
                disabled={busy !== null}
              >
                <span className="role-icon role-icon-admin">
                  <ShieldCheck size={20} />
                </span>
                <span className="role-text">
                  <strong>Masuk sebagai pengurus</strong>
                  <small>Verifikasi iuran, jual limbah, kelola rumah dan konten</small>
                </span>
                <span className="role-arrow">→</span>
              </button>
              <button
                type="button"
                className="role-card role-card-dashed"
                onClick={() => actions.signInAsUser?.("u-baru")}
                disabled={busy !== null}
              >
                <span className="role-icon">
                  <Home size={20} />
                </span>
                <span className="role-text">
                  <strong>Warga baru, belum punya rumah</strong>
                  <small>Coba pilih rumah lalu minta persetujuan pengurus</small>
                </span>
                <span className="role-arrow">→</span>
              </button>
              <Button variant="ghost" size="sm" onClick={() => enter("warga")}>
                Lanjut dengan akun contoh
              </Button>
            </div>
          ) : (
            <p className="login-note">Form login produksi tampil di panel autentikasi.</p>
          )}

          <div className="login-foot">
            <ShieldCheck size={15} />
            <p>
              Pada mode produksi, akses data dijaga di backend Convex: peran dibaca dari sesi,
              bukan dari pilihan di browser.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
