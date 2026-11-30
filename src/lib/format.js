import D from '../data/spa.js';

export function money(n) {
  const cents = Math.round(n * 100) % 100 !== 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: D.spa.currency,
    minimumFractionDigits: cents ? 2 : 0,
    maximumFractionDigits: cents ? 2 : 0,
  }).format(n);
}

export const pad = (n) => String(n).padStart(2, '0');
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function parseYmd(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export function addDays(dateStr, n) {
  const d = parseYmd(dateStr);
  d.setDate(d.getDate() + n);
  return ymd(d);
}
/** A Date for minute-of-day `min` on `dateStr`. */
export function at(dateStr, min) {
  const d = parseYmd(dateStr);
  d.setMinutes(min);
  return d;
}
export const today = () => ymd(new Date());
export function nowMin() {
  const n = new Date();
  return n.getHours() * 60 + n.getMinutes();
}
export function timeLabel(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${((h + 11) % 12) + 1}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`;
}
export function durLabel(m) {
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return `${h} hr${r ? ` ${r} min` : ''}`;
}
export function dayLabel(dateStr, long) {
  if (dateStr === today()) return 'Today';
  if (dateStr === addDays(today(), 1)) return 'Tomorrow';
  return parseYmd(dateStr).toLocaleDateString(
    'en-US',
    long ? { weekday: 'long', month: 'long', day: 'numeric' } : { weekday: 'short', month: 'short', day: 'numeric' },
  );
}
export function relative(dateStr, min) {
  const diff = at(dateStr, min) - new Date();
  const h = Math.round(diff / 36e5);
  if (h < 1) return 'starting soon';
  if (h < 24) return `in ${h} hour${h === 1 ? '' : 's'}`;
  const d = Math.round(h / 24);
  return `in ${d} day${d === 1 ? '' : 's'}`;
}
export function initials(name) {
  return (
    (name || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0])
      .join('')
      .toUpperCase() || 'K'
  );
}
export const firstName = (name) => (name || '').trim().split(/\s+/)[0] || '';

/** Deterministic string hash (FNV-1a), used for simulated availability. */
export function hash(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}
