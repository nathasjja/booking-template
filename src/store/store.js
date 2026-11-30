/*
 * App state: one immutable object, updated only through the actions below.
 * Components read it with useGuest().
 */
import { useSyncExternalStore } from 'react';
import D, { svc } from '../lib/catalog.js';
import { freeTherapists } from '../lib/availability.js';
import { quote } from '../lib/pricing.js';
import { freshState, load, save } from './repository.js';

let state = load();
const listeners = new Set();

function set(next) {
  state = next;
  save(state);
  listeners.forEach((fn) => fn());
}
/** Apply a mutation to a deep copy, then publish it. */
function update(fn) {
  const draft = structuredClone(state);
  fn(draft);
  set(draft);
}

export const getState = () => state;
export function useGuest() {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => state,
  );
}

const log = (st, label, pts) => st.pointsLog.unshift({ label, pts, at: Date.now() });

function releaseBooking(st, b, label) {
  b.status = 'cancelled';
  st.points = Math.max(0, st.points - b.points);
  st.lifetimePoints = Math.max(0, st.lifetimePoints - b.points);
  st.credit += b.credit || 0;
  if (label) log(st, label, -b.points);
}

export const actions = {
  toggleFavorite(id) {
    let on = false;
    update((st) => {
      const i = st.favorites.indexOf(id);
      if (i === -1) {
        st.favorites.push(id);
        on = true;
      } else st.favorites.splice(i, 1);
    });
    return on;
  },

  /**
   * Book a draft. Returns { ok: true, id } or { ok: false, reason } where
   * reason is 'taken' or 'too-long' (add-ons pushed past the free window).
   */
  confirmBooking(draft) {
    const s = svc(draft.serviceId);
    const q = quote(state, draft);
    const free = freeTherapists(state, s, draft.date, draft.min, draft.therapistId, draft.replaces, q.duration);
    if (!free.length) return { ok: false, reason: q.duration > s.duration ? 'too-long' : 'taken' };
    const id = `b${Date.now().toString(36)}`;
    update((st) => {
      if (draft.replaces) {
        const old = st.bookings.find((b) => b.id === draft.replaces);
        if (old && old.status !== 'cancelled') releaseBooking(st, old, null);
      }
      st.user = { name: draft.name.trim(), email: draft.email.trim(), phone: (draft.phone || '').trim() };
      st.bookings.push({
        id,
        serviceId: s.id,
        therapistId: free[0].id,
        date: draft.date,
        min: draft.min,
        duration: q.duration,
        addOns: [...draft.addOns],
        subtotal: q.subtotal,
        discount: q.discount,
        offer: q.offer ? q.offer.label : null,
        credit: q.credit,
        total: q.total,
        points: q.points,
        notes: draft.notes || '',
        status: 'upcoming',
        createdAt: Date.now(),
      });
      st.credit = Math.max(0, st.credit - q.credit);
      st.points += q.points;
      st.lifetimePoints += q.points;
      log(st, s.name, q.points);
    });
    return { ok: true, id };
  },

  cancelBooking(id) {
    update((st) => {
      const b = st.bookings.find((x) => x.id === id);
      if (b && b.status !== 'cancelled') releaseBooking(st, b, `Cancelled: ${svc(b.serviceId).name}`);
    });
  },

  rateBooking(id, n) {
    update((st) => {
      const b = st.bookings.find((x) => x.id === id);
      if (!b || b.rating) return;
      b.rating = n;
      st.points += 50;
      st.lifetimePoints += 50;
      log(st, `Rated ${svc(b.serviceId).name}`, 50);
    });
  },

  redeem(rewardId) {
    const r = D.rewards.find((x) => x.id === rewardId);
    if (!r || state.points < r.pts) return false;
    update((st) => {
      st.points -= r.pts;
      st.credit += r.credit;
      log(st, `Redeemed ${r.label}`, -r.pts);
    });
    return true;
  },

  joinWaitlist(serviceId, date) {
    update((st) => st.waitlist.push({ serviceId, date, at: Date.now() }));
  },

  sendGift(gift) {
    update((st) => {
      st.gifts.push({ ...gift, at: Date.now() });
      const pts = Math.floor(gift.amount * 0.5);
      st.points += pts;
      st.lifetimePoints += pts;
      log(st, `Gift card for ${gift.to}`, pts);
    });
  },

  joinCircle(planId) {
    update((st) => {
      st.membership = planId;
      st.points += 200;
      st.lifetimePoints += 200;
      log(st, 'Welcome to the Circle', 200);
    });
  },

  leaveCircle() {
    update((st) => {
      st.membership = null;
    });
  },

  reset() {
    set(freshState());
  },
};
