// Ethiopian Calendar (Amete Mihret) <-> Gregorian conversion
// Uses Julian Day Number algorithm.

const JD_EPOCH_OFFSET_AMETE_MIHRET = 1723856; // EE epoch
const JD_EPOCH_OFFSET_GREGORIAN = 1721426;

export const EC_MONTHS = [
  "መስከረም", "ጥቅምት", "ኅዳር", "ታኅሣሥ", "ጥር", "የካቲት",
  "መጋቢት", "ሚያዝያ", "ግንቦት", "ሰኔ", "ሐምሌ", "ነሐሴ", "ጳጉሜን"
];
export const EC_MONTHS_EN = [
  "Meskerem", "Tikimt", "Hidar", "Tahsas", "Tir", "Yekatit",
  "Megabit", "Miazia", "Ginbot", "Sene", "Hamle", "Nehase", "Pagume"
];

function gregorianToJDN(y: number, m: number, d: number): number {
  const a = Math.floor((14 - m) / 12);
  const yr = y + 4800 - a;
  const mo = m + 12 * a - 3;
  return d + Math.floor((153 * mo + 2) / 5) + 365 * yr +
    Math.floor(yr / 4) - Math.floor(yr / 100) + Math.floor(yr / 400) - 32045;
}

function jdnToEthiopian(jdn: number): { year: number; month: number; day: number } {
  const r = (jdn - JD_EPOCH_OFFSET_AMETE_MIHRET) % 1461;
  const n = (r % 365) + 365 * Math.floor(r / 1460);
  const year = 4 * Math.floor((jdn - JD_EPOCH_OFFSET_AMETE_MIHRET) / 1461) +
    Math.floor(r / 365) - Math.floor(r / 1460);
  const month = Math.floor(n / 30) + 1;
  const day = (n % 30) + 1;
  return { year, month, day };
}

function ethiopianToJDN(year: number, month: number, day: number): number {
  return (JD_EPOCH_OFFSET_AMETE_MIHRET + 365) + 365 * (year - 1) +
    Math.floor(year / 4) + 30 * month + day - 31;
}

function jdnToGregorian(jdn: number): { year: number; month: number; day: number } {
  const a = jdn + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor((146097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  return {
    day: e - Math.floor((153 * m + 2) / 5) + 1,
    month: m + 3 - 12 * Math.floor(m / 10),
    year: 100 * b + d - 4800 + Math.floor(m / 10),
  };
}

export interface ECDate { year: number; month: number; day: number; }

export function toEC(date: Date | string): ECDate {
  const d = typeof date === "string" ? new Date(date) : date;
  const jdn = gregorianToJDN(d.getFullYear(), d.getMonth() + 1, d.getDate());
  return jdnToEthiopian(jdn);
}

export function fromEC(ec: ECDate): Date {
  const jdn = ethiopianToJDN(ec.year, ec.month, ec.day);
  const g = jdnToGregorian(jdn);
  return new Date(g.year, g.month - 1, g.day);
}

export function formatEC(date: Date | string, opts: { withTime?: boolean; lang?: "am" | "en" } = {}): string {
  const ec = toEC(date);
  const months = opts.lang === "am" ? EC_MONTHS : EC_MONTHS_EN;
  const base = `${ec.day} ${months[ec.month - 1]} ${ec.year}`;
  if (opts.withTime) {
    const d = typeof date === "string" ? new Date(date) : date;
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `${base} ${hh}:${mm}`;
  }
  return base;
}

export function formatECShort(date: Date | string): string {
  const ec = toEC(date);
  return `${ec.day}/${ec.month}/${ec.year}`;
}

export function todayEC(): ECDate {
  return toEC(new Date());
}

export function daysBetween(a: Date | string, b: Date | string): number {
  const da = typeof a === "string" ? new Date(a) : a;
  const db = typeof b === "string" ? new Date(b) : b;
  return Math.floor((db.getTime() - da.getTime()) / 86400000);
}
