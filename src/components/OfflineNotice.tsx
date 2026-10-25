import { WifiOff } from "lucide-react";
import { useOnlineStatus } from "../app/useOnlineStatus";

/**
 * One persistent, low-noise status while the browser reports no connection.
 * Production text promises nothing about saving; preview text says plainly that
 * the demo keeps running from in-memory data.
 */
export function OfflineNotice({ mode = "preview" }: { mode?: "preview" | "production" }) {
  const online = useOnlineStatus();
  if (online) return null;

  return (
    <div className="offline-bar" role="status">
      <WifiOff size={16} aria-hidden="true" />
      <p>
        {mode === "production"
          ? "Tidak ada koneksi internet. Perubahan belum terkirim ke server — coba lagi setelah terhubung."
          : "Tidak ada koneksi internet. Mode Preview tetap berjalan dari data di perangkat ini."}
      </p>
    </div>
  );
}
