/**
 * Convex membungkus error server dengan header request, awalan “Server Error”,
 * dan stack trace. Ambil pesan aslinya agar form tidak menampilkan detail
 * internal seperti nama fungsi atau nomor baris.
 */
export function cleanErrorMessage(
  error: unknown,
  fallback = "Terjadi kesalahan. Coba lagi.",
): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "";
  if (!raw.trim()) return fallback;

  const uncaught = raw.match(/Uncaught Error:\s*([^\n]+)/);
  if (uncaught?.[1]) return uncaught[1].trim();

  const server = raw.match(/Server Error\s*\n+([^\n]+)/);
  if (server?.[1]) return server[1].trim();

  const firstLine = raw
    .split("\n")
    .map((line) => line.trim())
    .find((line) => line && !line.startsWith("[CONVEX"));

  return firstLine ?? raw.trim();
}
