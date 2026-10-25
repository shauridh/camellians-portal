import type { Role, ViewMode } from "../types";

export const ADMIN_ONLY_MESSAGE = "Aksi ini hanya dapat dilakukan pengurus cluster.";

export function canManage(role: Role | null | undefined): boolean {
  return role === "admin";
}

/**
 * Peran yang dipakai seluruh gerbang izin di UI. Akun pengurus yang memilih
 * mode warga bertindak sebagai warga: bisa bayar iuran dan setor limbah, tetapi
 * tidak mendapat alat pencatatan dan verifikasi pengurus.
 */
export function effectiveRole(role: Role, mode: ViewMode): Role {
  return role === "admin" && mode === "warga" ? "warga" : role;
}

export function assertCanManage(role: Role | null | undefined): void {
  if (!canManage(role)) throw new Error(ADMIN_ONLY_MESSAGE);
}

export function assertCanManageDeposit(
  role: Role | null | undefined,
  status: "menunggu" | "terverifikasi" | "ditolak",
): void {
  if (!canManage(role) && status !== "menunggu") {
    throw new Error(ADMIN_ONLY_MESSAGE);
  }
}

export function assertOwnerOrAdmin(
  role: Role | null | undefined,
  actorId: string | undefined,
  ownerId: string,
): void {
  if (!canManage(role) && actorId !== ownerId) {
    throw new Error("Anda hanya dapat mengubah data milik sendiri.");
  }
}
