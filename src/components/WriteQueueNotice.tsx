import { useCallback, useEffect, useState } from "react";
import { CloudUpload, RefreshCw } from "lucide-react";
import { useOnlineStatus } from "../app/useOnlineStatus";
import { useToast } from "./ToastProvider";
import {
  flushWrites,
  getWriteTasks,
  hasWriteRunner,
  subscribeWrites,
} from "../prod/writeQueue";

function useWriteQueue(): { count: number; canFlush: boolean } {
  const [state, setState] = useState(() => ({
    count: getWriteTasks().length,
    canFlush: hasWriteRunner(),
  }));

  useEffect(() => {
    const read = () =>
      setState({ count: getWriteTasks().length, canFlush: hasWriteRunner() });
    read();
    return subscribeWrites(read);
  }, []);

  return state;
}

/**
 * Sits above the page while changes wait for a connection. It is the honest
 * counterpart to a form that already looked saved: the data is on this device,
 * not on the server, until this line disappears.
 */
export function WriteQueueNotice() {
  const online = useOnlineStatus();
  const { count, canFlush } = useWriteQueue();
  const { push } = useToast();
  const [busy, setBusy] = useState(false);

  const runFlush = useCallback(async () => {
    if (!hasWriteRunner()) return;
    setBusy(true);
    try {
      const { sent, failed } = await flushWrites();
      if (sent > 0) {
        push(
          "success",
          `${sent} perubahan tertunda sudah terkirim${failed > 0 ? `, ${failed} ditolak server` : ""}.`,
        );
      } else if (failed > 0) {
        push("error", `${failed} perubahan tertunda ditolak server. Periksa datanya.`);
      }
    } finally {
      setBusy(false);
    }
  }, [push]);

  // Only when the connection returns (or on load): retrying on every render
  // would hammer a server that is still unreachable.
  useEffect(() => {
    if (!online || !canFlush) return;
    if (getWriteTasks().length === 0) return;
    void runFlush();
  }, [online, canFlush, runFlush]);

  if (count === 0) return null;

  const label =
    count === 1 ? "1 perubahan menunggu dikirim" : `${count} perubahan menunggu dikirim`;

  return (
    <div className="queue-bar" role="status">
      <CloudUpload size={16} aria-hidden="true" />
      <p>
        {label}. {online ? "Tersimpan di perangkat ini." : "Akan dikirim otomatis saat online."}
      </p>
      {canFlush ? (
        <button
          type="button"
          className="queue-bar-action"
          disabled={!online || busy}
          onClick={() => void runFlush()}
        >
          <RefreshCw size={14} aria-hidden="true" />
          {busy ? "Mengirim…" : "Kirim sekarang"}
        </button>
      ) : null}
    </div>
  );
}
