export function requireText(value: string, label: string, maxLength = 500): string {
  const trimmed = value.trim();
  if (!trimmed) throw new Error(`${label} wajib diisi.`);
  if (trimmed.length > maxLength) {
    throw new Error(`${label} maksimal ${maxLength} karakter.`);
  }
  return trimmed;
}

export function optionalText(value: string | undefined, maxLength = 500): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (trimmed.length > maxLength) {
    throw new Error(`Teks pendukung maksimal ${maxLength} karakter.`);
  }
  return trimmed;
}

export function requireAmount(value: number, label = "Nominal"): number {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${label} harus lebih besar dari nol.`);
  }
  if (!Number.isInteger(value)) {
    throw new Error(`${label} harus berupa bilangan bulat rupiah.`);
  }
  return value;
}

export function requireISODate(value: string, label = "Tanggal"): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error(`${label} tidak valid.`);
  }
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    throw new Error(`${label} tidak valid.`);
  }
  return value;
}

export function requireTime(value: string, label = "Jam"): string {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
    throw new Error(`${label} tidak valid.`);
  }
  return value;
}

export function requireTimeOrder(start: string, end: string): void {
  if (end <= start) throw new Error("Jam selesai harus setelah jam mulai.");
}

export function requireWeight(value: number, max = 200): number {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error("Berat setoran harus lebih besar dari nol.");
  }
  if (value > max) throw new Error(`Satu catatan setoran maksimal ${max} kg.`);
  return value;
}
