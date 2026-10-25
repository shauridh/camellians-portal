import { StrictMode, useEffect, useRef, useState, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ConvexReactClient, useQuery } from "convex/react";
import { ConvexAuthProvider, useAuthActions, useConvexAuth } from "@convex-dev/auth/react";
import { ShieldCheck } from "lucide-react";
import { CamelliaGlyph } from "./components/BrandMark";
import { ToastProvider } from "./components/ToastProvider";
import { PortalApp, SplashScreen } from "./app/PortalApp";
import { ConvexPortalProvider } from "./prod/ConvexPortalProvider";
import { Portals } from "./app/login-copy";
import { Button, Field, Input, Select } from "./components/ui";
import { OfflineNotice } from "./components/OfflineNotice";
import {
  SESSION_ENDED_NOTICE,
  consumeSignOutRequested,
  shouldAnnounceSessionEnd,
} from "./prod/session";
import { PENDING_HOUSEHOLD_KEY, apiRefs } from "./prod/apiRefs";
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
        Setel <code>VITE_APP_MODE=production</code> dan <code>VITE_CONVEX_URL</code> pada
        environment hosting, lalu build ulang.
      </p>
    </div>
  );
}

function LoginForm({ notice }: { notice: string | null }) {
  const { signIn } = useAuthActions();
  const [flow, setFlow] = useState<"signIn" | "signUp">("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [householdId, setHouseholdId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const openHouses = useQuery(apiRefs.openHouseholds);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!email.trim() || password.length < 8) {
      setError("Masukkan email dan kata sandi minimal 8 karakter.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await signIn("password", { email: email.trim(), password, flow });
      if (flow === "signUp" && householdId) {
        window.localStorage.setItem(PENDING_HOUSEHOLD_KEY, householdId);
      }
    } catch {
      setError(
        flow === "signIn"
          ? "Email atau kata sandi tidak cocok. Periksa kembali atau daftar akun baru."
          : "Pendaftaran gagal. Gunakan email yang belum terdaftar dan kata sandi minimal 8 karakter.",
      );
    } finally {
      setBusy(false);
    }
  }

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
            <h2>{flow === "signIn" ? "Masuk ke portal" : "Buat akun warga"}</h2>
            <p>
              {flow === "signIn"
                ? "Gunakan email dan kata sandi yang terdaftar oleh pengurus."
                : "Pendaftaran baru otomatis mendapat peran warga. Admin ditetapkan pengurus melalui backend."}
            </p>
          </div>
          <form className="form-grid" onSubmit={submit}>
            <Field label="Email" htmlFor="login-email" className="span-2">
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </Field>
            <Field
              label="Kata sandi"
              htmlFor="login-password"
              className="span-2"
              hint="Minimal 8 karakter."
            >
              <Input
                id="login-password"
                type="password"
                autoComplete={flow === "signIn" ? "current-password" : "new-password"}
                required
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </Field>
            {flow === "signUp" ? (
              <Field
                label="Rumah Anda (opsional)"
                htmlFor="login-house"
                className="span-2"
                hint="Pengurus menyetujui tiap akun. Rumah yang sudah dihuni dapat dipilih anggota keluarga."
              >
                <Select
                  id="login-house"
                  value={householdId}
                  onChange={(event) => setHouseholdId(event.target.value)}
                >
                  <option value="">Pilih rumah nanti</option>
                  {(openHouses ?? []).map((house) => (
                    <option key={house.id} value={house.id}>
                      {house.address}
                      {house.status === "belum_dihuni" ? " · kosong" : " · sudah dihuni"}
                    </option>
                  ))}
                </Select>
              </Field>
            ) : null}
            {error ? (
              <p className="form-error span-2" role="alert">
                {error}
              </p>
            ) : null}
            <div className="span-2 login-submit">
              <Button type="submit" loading={busy}>
                {flow === "signIn" ? "Masuk" : "Daftar"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setFlow(flow === "signIn" ? "signUp" : "signIn")}
              >
                {flow === "signIn" ? "Belum punya akun? Daftar" : "Sudah punya akun? Masuk"}
              </Button>
            </div>
          </form>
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
  if (!isAuthenticated) return <LoginForm notice={notice} />;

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

  if (!convexUrl || !/^https?:\/\//i.test(convexUrl)) {
    root.render(
      <ConfigError message="VITE_CONVEX_URL tidak ditemukan atau bukan URL http(s) yang valid." />,
    );
    return;
  }

  const client = new ConvexReactClient(convexUrl);
  root.render(
    <StrictMode>
      <ToastProvider>
        <ConvexAuthProvider client={client}>
          <BrowserRouter>
            <AuthGate />
          </BrowserRouter>
        </ConvexAuthProvider>
      </ToastProvider>
    </StrictMode>,
  );
}
