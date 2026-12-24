// Tarih yardımcıları. Tarihleri Firestore'da milisaniye (Date.now()) olarak saklıyoruz.

export const LOAN_DAYS = 14; // ödünç süresi (gün)
const DAY_MS = 24 * 60 * 60 * 1000; // bir günün milisaniye karşılığı

export function addDays(timestamp: number, days: number): number {
  return timestamp + days * DAY_MS;
}

// 1734000000000 -> "24.12.2026"
export function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString('tr-TR');
}

// Son teslim tarihine kaç gün kaldı? Geçtiyse eksi değer döner.
export function daysUntil(timestamp: number, now: number = Date.now()): number {
  return Math.ceil((timestamp - now) / DAY_MS);
}

export function isOverdue(dueDate: number, now: number = Date.now()): boolean {
  return dueDate < now;
}
