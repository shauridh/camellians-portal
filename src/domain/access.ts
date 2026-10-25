import type { Role } from "../types";

export const ADMIN_ONLY_MESSAGE = "Aksi ini hanya dapat dilakukan pengurus cluster.";

export function canManage(role: Role | null | undefined): boolean {
  return role === "admin";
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
