/*
 * Availability engine.
 * Other guests' bookings are simulated deterministically so the calendar looks
 * real. In production, replace synthBusy() with data from the backend
 * (see src/store/repository.js).
 */
import D, { therapistsFor } from './catalog.js';
import { addDays, at, hash, nowMin, parseYmd, today } from './format.js';

export const LAST_MINUTE_HOURS = 12;
export const LAST_MINUTE_PCT = 20;

export const works = (t, dateStr) => t.days.includes(parseYmd(dateStr).getDay());

function busyRate(dateStr, min) {
  const dow = parseYmd(dateStr).getDay();
  let r = 0.3;
  if (dow === 0 || dow === 6) r += 0.18;
  if (dow === 5) r += 0.08;
  if (dow === 2 || dow === 3) r -= 0.08;
  if (min >= 17 * 60) r += 0.12;
  if (min < 11 * 60) r -= 0.06;
  return r;
}

export function synthBusy(tid, dateStr, min) {
  return (hash(`${tid}|${dateStr}|${min}`) % 1000) / 1000 < busyRate(dateStr, min);
}

export const activeBookings = (state) => state.bookings.filter((b) => b.status !== 'cancelled');

function guestBusy(state, tid, dateStr, start, dur, ignoreId) {
  return activeBookings(state).some(
    (b) => b.id !== ignoreId && b.therapistId === tid && b.date === dateStr && start < b.min + b.duration && b.min < start + dur,
  );
}

export function freeTherapists(state, s, dateStr, start, pref, ignoreId, dur = s.duration) {
  if (start + dur > D.spa.close) return [];
  return therapistsFor(s).filter((t) => {
    if (pref !== 'any' && t.id !== pref) return false;
    if (!works(t, dateStr)) return false;
    for (let m = start; m < start + dur; m += 30) if (synthBusy(t.id, dateStr, m)) return false;
    return !guestBusy(state, t.id, dateStr, start, dur, ignoreId);
  });
}

export function slotsFor(state, s, dateStr, pref = 'any', ignoreId = null) {
  const out = [];
  const cutoff = dateStr === today() ? nowMin() + 45 : -1;
  for (let m = D.spa.open; m + s.duration <= D.spa.close; m += 30) {
    if (m < cutoff) continue;
    const free = freeTherapists(state, s, dateStr, m, pref, ignoreId);
    if (free.length) out.push({ min: m, therapists: free.map((t) => t.id) });
  }
  return out;
}

export function isLastMinute(dateStr, min) {
  const diff = at(dateStr, min) - new Date();
  return diff > 0 && diff <= LAST_MINUTE_HOURS * 36e5;
}

/** Empty slots in the next few hours, offered at 20% off to fill the book. */
export function openings(state, limit = 8) {
  const res = [];
  const days = [today(), addDays(today(), 1)];
  D.services.forEach((s) => {
    days.forEach((day) => {
      const slots = slotsFor(state, s, day).filter((x) => isLastMinute(day, x.min));
      if (!slots.length) return;
      const pick = slots[hash(s.id + day) % slots.length];
      res.push({ service: s, date: day, min: pick.min, therapistId: pick.therapists[0] });
    });
  });
  res.sort((a, b) => at(a.date, a.min) - at(b.date, b.min));
  const seen = new Set();
  return res
    .filter((o) => {
      if (seen.has(o.service.id)) return false;
      seen.add(o.service.id);
      return true;
    })
    .slice(0, limit);
}

export function bookingState(b) {
  if (b.status === 'cancelled') return 'cancelled';
  return at(b.date, b.min + b.duration) < new Date() ? 'completed' : 'upcoming';
}
