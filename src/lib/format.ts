export function formatVnd(amount: number): string {
  return `${Math.round(amount).toLocaleString('vi-VN')}đ`;
}

export function formatCompactVnd(amount: number): string {
  if (amount >= 1000 && amount % 1000 === 0) {
    return `${amount / 1000}k`;
  }
  return formatVnd(amount);
}

const WEEKDAYS_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

export function formatDayShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const dow = WEEKDAYS_SHORT[d.getDay()];
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dow}, ${dd}/${mm}`;
}

export function formatTimeRange(startsAt: string, endsAt: string): string {
  const s = new Date(startsAt);
  const e = new Date(endsAt);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return '';
  const fmt = (d: Date) =>
    `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return `${fmt(s)}–${fmt(e)}`;
}

export function formatDurationMinutes(startsAt: string, endsAt: string): number {
  const s = new Date(startsAt).getTime();
  const e = new Date(endsAt).getTime();
  if (Number.isNaN(s) || Number.isNaN(e) || e <= s) return 0;
  return Math.round((e - s) / 60000);
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'MM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const AVATAR_PASTELS = ['#EFE7FF', '#FFE6F4', '#E4FBD3', '#DCF2FF', '#FFF2D8'];

export function getAvatarPastel(seed: number | string): string {
  const str = String(seed);
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PASTELS[hash % AVATAR_PASTELS.length];
}

export function toDatetimeLocalValue(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}

export function localDatetimeToUtcIso(localValue: string): string {
  const date = new Date(localValue);
  if (Number.isNaN(date.getTime())) {
    throw new Error('Thời gian không hợp lệ');
  }
  return date.toISOString();
}

export function getDefaultFutureWindow(): { startLocal: string; endLocal: string } {
  const start = new Date(Date.now() + 3 * 60 * 60 * 1000);
  start.setMinutes(0, 0, 0);
  if (start.getTime() <= Date.now() + 30 * 60 * 1000) {
    start.setHours(start.getHours() + 1);
  }
  const end = new Date(start.getTime() + 120 * 60 * 1000);
  return {
    startLocal: toDatetimeLocalValue(start),
    endLocal: toDatetimeLocalValue(end),
  };
}

export interface DayOption {
  key: string;
  dow: string;
  dayNum: string;
  startIso: string;
  endIso: string;
}

export function buildNextDays(count = 5): DayOption[] {
  const out: DayOption[] = [];
  const base = new Date();
  for (let i = 0; i < count; i += 1) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
    const end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
    out.push({
      key: `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`,
      dow: WEEKDAYS_SHORT[d.getDay()],
      dayNum: String(d.getDate()).padStart(2, '0'),
      startIso: start.toISOString(),
      endIso: end.toISOString(),
    });
  }
  return out;
}
