import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { usePortal } from "./portal";
import { PortalLayout } from "./PortalLayout";
import { LoginScreen } from "./LoginScreen";
import { Dashboard } from "../pages/Dashboard";
import { KabarPage } from "../pages/KabarPage";
import { KasLimbahPage } from "../pages/KasLimbahPage";
import { WargaPage } from "../pages/WargaPage";
import { ProfilPage } from "../pages/ProfilPage";
import { SetelanPage } from "../pages/SetelanPage";
import { Button } from "../components/ui";
import { CamelliaGlyph } from "../components/BrandMark";

export function SplashScreen({ label = "Menyiapkan Camellians…" }: { label?: string }) {
  return (
    <div className="splash">
      <span className="splash-mark" aria-hidden="true">
        <CamelliaGlyph size={30} />
      </span>
      <p role="status">{label}</p>
    </div>
  );
}

/** Keeps the query string when an old URL is rewritten, so `?tab=` and `?bayar=` still work. */
function LegacyRedirect({ to }: { to: string }) {
  const { search } = useLocation();
  return <Navigate to={`${to}${search}`} replace />;
}

function NotFound() {
  return (
    <div className="not-found">
      <p className="not-found-code">404</p>
      <h2>Halaman tidak ditemukan</h2>
      <p>Tautan mungkin sudah berubah. Kembali ke beranda untuk melanjutkan.</p>
      <Link to="/">
        <Button>Kembali ke beranda</Button>
      </Link>
    </div>
  );
}

export function PortalApp() {
  const { user, loading, error } = usePortal();

  if (loading) return <SplashScreen />;
  if (error) {
    return (
      <div className="splash">
        <h1>Profil warga belum siap</h1>
        <p role="alert">{error}</p>
        <p className="splash-hint">Muat ulang halaman. Bila masalah berlanjut, hubungi pengurus cluster.</p>
      </div>
    );
  }
  if (!user) return <LoginScreen />;

  return (
    <Routes>
      <Route element={<PortalLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="kabar" element={<KabarPage />} />
        <Route path="kas-limbah" element={<KasLimbahPage />} />
        <Route path="warga" element={<WargaPage />} />
        <Route path="profil" element={<ProfilPage />} />
        <Route path="setelan" element={<SetelanPage />} />
        <Route path="tabungan" element={<LegacyRedirect to="/kas-limbah" />} />
        <Route path="pengaturan" element={<LegacyRedirect to="/setelan" />} />
        <Route path="kas" element={<Navigate to="/kas-limbah?tab=kas" replace />} />
        <Route path="limbah" element={<Navigate to="/kas-limbah?tab=limbah" replace />} />
        <Route path="informasi" element={<Navigate to="/kabar?tab=informasi" replace />} />
        <Route path="agenda" element={<Navigate to="/kabar?tab=agenda" replace />} />
        <Route path="galeri" element={<Navigate to="/kabar?tab=galeri" replace />} />
        <Route path="poling" element={<Navigate to="/kabar?tab=poling" replace />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
