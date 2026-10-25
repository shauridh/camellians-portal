import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, LogOut, ShieldCheck, UserRound } from "lucide-react";
import { usePortal } from "../app/portal";
import { Avatar, Button, Modal, Segmented } from "./ui";

/**
 * Menu akun dari avatar di header. Isinya ringkasan warga (nama, peran, rumah),
 * pintu ke profil lengkap, dan tombol keluar. Tombol keluar dulu tersembunyi di
 * dalam kartu identitas halaman Profil; sekarang ia satu ketukan dari mana pun.
 *
 * Akun yang ditugaskan menjadi pengurus mendapat sakelar mode: bekerja sebagai
 * warga (bayar iuran, setor limbah) atau sebagai pengurus (pencatatan, jual,
 * verifikasi). `compact` dipakai bar mobile: hanya avatar yang tampil.
 */
export function AccountMenu({ compact = false }: { compact?: boolean }) {
  const { user, households, actions, viewMode, isAdminAccount } = usePortal();
  const [open, setOpen] = useState(false);
  const isAdmin = user?.role === "admin";
  const name = user?.name ?? "Warga";
  // Pengurus yang juga warga tetap ingin melihat alamat rumahnya, bukan label
  // sekretariat, saat berada di mode warga.
  const address =
    households.find((household) => household.id === user?.householdId)?.address ?? user?.unit;

  return (
    <>
      <button
        type="button"
        className={compact ? "mobile-avatar" : "account-trigger"}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="Menu akun warga"
        onClick={() => setOpen(true)}
      >
        <Avatar name={name} size={compact ? 30 : 34} />
        {compact ? null : (
          <span>
            <strong>{name}</strong>
            <small>{isAdmin ? "Pengurus" : isAdminAccount ? "Mode warga" : "Warga"}</small>
          </span>
        )}
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title="Akun warga" sheet>
        <div className="account-sheet">
          <div className="account-sheet-head">
            <Avatar name={name} size={48} />
            <div>
              <span className="account-sheet-role">
                {isAdmin ? (
                  <ShieldCheck size={13} aria-hidden="true" />
                ) : (
                  <UserRound size={13} aria-hidden="true" />
                )}
                {isAdmin ? "Pengurus Cluster Camellia" : "Warga Cluster Camellia"}
              </span>
              <strong>{name}</strong>
              {address ? <small>{address}</small> : null}
            </div>
          </div>

          {isAdminAccount ? (
            <div className="account-mode">
              <p className="account-mode-title">Mode tampilan</p>
              <Segmented
                label="Mode tampilan akun"
                value={viewMode}
                onChange={actions.setViewMode}
                options={[
                  { value: "warga", label: "Warga" },
                  { value: "pengurus", label: "Pengurus" },
                ]}
              />
              <p className="account-mode-hint">
                Mode pengurus membuka pencatatan kas, verifikasi, dan penjualan limbah. Bayar
                iuran dan setor limbah tersedia di mode warga.
              </p>
            </div>
          ) : null}

          <Link to="/profil" className="account-sheet-link" onClick={() => setOpen(false)}>
            <span>
              Profil lengkap
              <small>Data personal, rumah, dan anggota keluarga</small>
            </span>
            <ChevronRight size={16} aria-hidden="true" />
          </Link>

          <Button variant="secondary" onClick={() => actions.signOut()}>
            <LogOut size={15} aria-hidden="true" /> Keluar
          </Button>
        </div>
      </Modal>
    </>
  );
}
