import { StrictMode, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ConvexReactClient, useConvexAuth } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { ClerkProvider, SignIn, useAuth } from "@clerk/react";
import { ShieldCheck } from "lucide-react";
import { CamelliaGlyph } from "./components/BrandMark";
import { ToastProvider } from "./components/ToastProvider";
import { PortalApp, SplashScreen } from "./app/PortalApp";
import { ConvexPortalProvider } from "./prod/ConvexPortalProvider";
import { Portals } from "./app/login-copy";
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
 * Layar masuk memakai komponen Clerk. Latar dan panel kiri tetap milik portal,
 * jadi tampilannya tidak terasa seperti halaman pihak ketiga.
 */
function SignInPanel({ notice }: { notice: string | null }) {
  return (
    <div className="login-page login-page-prod">
      <section className="login-visual">
        <div className="login-visual-inner">
          <div className="login-brand">
            <CamelliaGlyph size={24} />
            <span>Camellians</span>
          </div>
          <h1>Akses warga dengan akun yang aman.</h1>
          <p className="login-lede">{Portals.lede}</p>
          <ul className="login-highlights">
            {Portals.points.map((point) => (
              <li key={point.title}>
                <ShieldCheck size={18} />
                <span>
                  <strong>{point.title}</strong> {point.text}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="login-panel">
        <div className="login-card">
          <OfflineNotice mode="production" />
          {notice ? (
            <p className="session-notice" role="status">
              {notice}
            </p>
          ) : null}
          <div className="login-card-head">
            <h2>Masuk ke portal</h2>
            <p>
              Daftar dengan email, pilih rumah, lalu pengurus memverifikasi akun Anda.
            </p>
          </div>
          <SignIn
            routing="hash"
            appearance={{
              variables: { colorPrimary: "#2f7d5b", borderRadius: "12px" },
              elements: { rootBox: "clerk-root", card: "clerk-card" },
            }}
          />
        </div>
      </section>
    </div>
  );
}

function AuthGate() {
  const { isLoading, isAuthenticated } = useConvexAuth();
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
  if (!isAuthenticated) return <SignInPanel notice={notice} />;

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
        <ClerkProvider publishableKey={clerkKey}>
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
