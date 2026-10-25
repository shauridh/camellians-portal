import { StrictMode, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, useLocation } from "react-router-dom";
import { ConvexReactClient, useConvexAuth } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { ClerkProvider, SignIn, SignUp, useAuth } from "@clerk/react";
import { idID } from "@clerk/localizations";
import { Recycle, ShieldCheck, UsersRound, Wallet } from "lucide-react";
import { CamelliaGlyph } from "./components/BrandMark";
import { ToastProvider } from "./components/ToastProvider";
import { PortalApp, SplashScreen } from "./app/PortalApp";
import { ConvexPortalProvider } from "./prod/ConvexPortalProvider";
import { OfflineNotice } from "./components/OfflineNotice";
import {
  SESSION_ENDED_NOTICE,
  consumeSignOutRequested,
  shouldAnnounceSessionEnd,
} from "./prod/session";
import "@fontsource-variable/plus-jakarta-sans";
import "./styles.css";
import "./styles-modern.css";
import "./styles-glass.css";

function ConfigError({ message }: { message: string }) {
  return (
    <div className="splash">
      <span className="splash-mark" aria-hidden="true">
        <ShieldCheck size={26} />
      </span>
      <h1>Konfigurasi production belum lengkap</h1>
      <p role="alert">{message}</p>
      <p className="splash-hint">
        Setel <code>VITE_APP_MODE=production</code>, <code>VITE_CONVEX_URL</code>, dan{" "}
        <code>VITE_CLERK_PUBLISHABLE_KEY</code> pada environment hosting, lalu build ulang.
      </p>
    </div>
  );
}

/**
 * idID belum memuat placeholder field, jadi dua kunci itu diisi sendiri supaya
 * layar masuk tidak berpindah bahasa di tengah form.
 */
const LOGIN_LOCALIZATION = {
  ...idID,
  formFieldInputPlaceholder__emailAddress: "Masukkan alamat email",
  formFieldInputPlaceholder__emailAddress_username: "Masukkan email atau username",
  formFieldInputPlaceholder__password: "Masukkan kata sandi",
  formFieldInputPlaceholder__signUpPassword: "Buat kata sandi",
};

const LOGIN_POINTS = [
  {
    icon: Wallet,
    title: "Kas yang bisa diperiksa",
    text: "Setiap iuran tercatat per rumah dan diverifikasi pengurus.",
  },
  {
    icon: Recycle,
    title: "Setoran limbah langsung tercatat",
    text: "Minyak jelantah dan botol plastik dalam satu formulir.",
  },
  {
    icon: UsersRound,
    title: "Data rumah milik Anda",
    text: "Anggota keluarga dan kendaraan dikelola sendiri oleh warga.",
  },
] as const;

/** Tampilan kartu Clerk dipakai bersama oleh form masuk dan form daftar. */
const CLERK_APPEARANCE = {
  variables: {
    colorPrimary: "#2f7d5b",
    borderRadius: "12px",
    fontFamily: "var(--font)",
    fontSize: "14px",
  },
  elements: {
    rootBox: "login-clerk-root",
    cardBox: "login-clerk-card-box",
    header: "login-clerk-header",
    socialButtonsBlockButton: "login-clerk-social",
    dividerLine: "login-clerk-divider",
    formFieldLabel: "login-clerk-label",
    formFieldInput: "login-clerk-input",
    formButtonPrimary: "login-clerk-submit",
    footer: "login-clerk-footer login-clerk-footer-hidden",
    footerActionLink: "login-clerk-link",
    formFieldErrorText: "login-clerk-error",
    alertText: "login-clerk-alert-text",
  },
};

/**
 * Layar masuk memakai komponen Clerk. Panel kiri milik portal, panel kanan
 * hanya menyisakan satu permukaan (kartu Clerk) supaya tidak ada bingkai ganda.
 *
 * Daftar dirender sendiri di `/daftar`: Clerk production menerbitkan hostname
 * Account Portal `accounts.<domain>` yang tidak pernah mendapat sertifikat,
 * sehingga tautan bawaan ke portal berakhir halaman kosong.
 */
function SignInPanel({
  mode,
  notice,
}: {
  mode: "sign-in" | "sign-up";
  notice: string | null;
}) {
  return (
    <div className="login-page login-page-prod">
      <section className="login-visual">
        <span className="login-visual-mark" aria-hidden="true">
          <CamelliaGlyph size={360} />
        </span>
        <div className="login-visual-inner">
          <div className="login-brand">
            <CamelliaGlyph size={26} />
            <span>Camellians</span>
          </div>
          <p className="login-eyebrow">Portal warga · Cluster Camellia</p>
          <h1>Iuran dan setoran limbah, rapi per rumah.</h1>
          <p className="login-lede">
            Bayar iuran tanpa keluar rumah, catat setoran minyak jelantah dan botol plastik,
            lalu periksa sendiri kas dan data keluarga Anda.
          </p>
          <ul className="login-highlights">
            {LOGIN_POINTS.map((point) => (
              <li key={point.title}>
                <span className="login-point-icon">
                  <point.icon size={18} />
                </span>
                <span>
                  <strong>{point.title}</strong>
                  <span className="login-point-text">{point.text}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="login-trust">
            <ShieldCheck size={16} aria-hidden="true" />
            Hanya pengurus dan warga terverifikasi yang dapat membuka data rumah.
          </p>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-auth">
          <OfflineNotice mode="production" />
          {notice ? (
            <p className="session-notice" role="status">
              {notice}
            </p>
          ) : null}
          <header className="login-auth-head">
            <p className="login-eyebrow login-eyebrow-ink">Akun warga</p>
            <h2>{mode === "sign-up" ? "Buat akun warga" : "Masuk ke portal"}</h2>
            <p>
              {mode === "sign-up"
                ? "Daftar dengan email warga Anda. Setelah akun dibuat, pilih rumah lalu tunggu verifikasi pengurus."
                : "Gunakan email warga Anda. Akun baru memilih rumah lebih dulu, lalu pengurus memverifikasinya."}
            </p>
          </header>
          {mode === "sign-up" ? (
            <SignUp routing="hash" fallbackRedirectUrl="/" appearance={CLERK_APPEARANCE} />
          ) : (
            <SignIn routing="hash" appearance={CLERK_APPEARANCE} />
          )}
          <p className="login-auth-switch">
            {mode === "sign-up" ? (
              <>
                Sudah punya akun? <Link to="/">Masuk</Link>
              </>
            ) : (
              <>
                Belum punya akun? <Link to="/daftar">Daftar</Link>
              </>
            )}
          </p>
          <p className="login-auth-help">
            Kata sandi dan verifikasi email dikelola Clerk. Pengurus tidak dapat melihat kata
            sandi Anda.
          </p>
        </div>
      </section>
    </div>
  );
}

function AuthGate() {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const { pathname } = useLocation();
  const [notice, setNotice] = useState<string | null>(null);
  const wasAuthenticated = useRef(false);

  useEffect(() => {
    if (isLoading) return;
    if (isAuthenticated) {
      wasAuthenticated.current = true;
      setNotice(null);
      return;
    }
    if (
      shouldAnnounceSessionEnd({
        wasAuthenticated: wasAuthenticated.current,
        isAuthenticated,
        signedOutByUser: consumeSignOutRequested(),
      })
    ) {
      setNotice(SESSION_ENDED_NOTICE);
    }
    wasAuthenticated.current = false;
  }, [isAuthenticated, isLoading]);

  if (isLoading) return <SplashScreen label="Memeriksa sesi warga…" />;
  if (!isAuthenticated) {
    const mode = pathname === "/daftar" ? "sign-up" : "sign-in";
    return <SignInPanel mode={mode} notice={notice} />;
  }

  return (
    <ConvexPortalProvider>
      <PortalApp />
    </ConvexPortalProvider>
  );
}

export function mount() {
  const container = document.getElementById("root");
  if (!container) throw new Error("Elemen root tidak ditemukan.");
  const root = createRoot(container);
  const convexUrl = import.meta.env.VITE_CONVEX_URL;
  const clerkKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

  if (!convexUrl || !/^https?:\/\//i.test(convexUrl)) {
    root.render(
      <ConfigError message="VITE_CONVEX_URL tidak ditemukan atau bukan URL http(s) yang valid." />,
    );
    return;
  }
  if (!clerkKey) {
    root.render(
      <ConfigError message="VITE_CLERK_PUBLISHABLE_KEY tidak ditemukan; login tidak bisa dimuat." />,
    );
    return;
  }

  const client = new ConvexReactClient(convexUrl);
  root.render(
    <StrictMode>
      <ToastProvider>
        <ClerkProvider publishableKey={clerkKey} localization={LOGIN_LOCALIZATION}>
          <ConvexProviderWithClerk client={client} useAuth={useAuth}>
            <BrowserRouter>
              <AuthGate />
            </BrowserRouter>
          </ConvexProviderWithClerk>
        </ClerkProvider>
      </ToastProvider>
    </StrictMode>,
  );
}
