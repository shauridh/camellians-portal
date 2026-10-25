export const OFFLINE_MESSAGE =
  "Tidak ada koneksi internet. Perubahan belum terkirim — coba lagi setelah terhubung.";

/**
 * Called before a production mutation reaches the network. Without it the form
 * shows whatever the browser throws ("Failed to fetch"), which reads like a
 * broken app instead of a missing connection. Pure so it can be unit tested.
 */
export function assertOnline(
  isOnline: boolean = typeof navigator === "undefined" ? true : navigator.onLine,
): void {
  if (!isOnline) throw new Error(OFFLINE_MESSAGE);
}
