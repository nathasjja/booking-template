import D, { addOn, svc } from './catalog.js';
import { activeBookings, isLastMinute, LAST_MINUTE_PCT } from './availability.js';

export function tierFor(lifetime) {
  let cur = D.tiers[0];
  let next = null;
  D.tiers.forEach((t, i) => {
    if (lifetime >= t.min) {
      cur = t;
      next = D.tiers[i + 1] || null;
    }
  });
  return { cur, next };
}

export function multiplier(state) {
  const m = { seed: 1, bloom: 1.25, radiance: 1.5 }[tierFor(state.lifetimePoints).cur.id] || 1;
  return state.membership ? m * 2 : m;
}

export const priorBookings = (state, ignoreId) => activeBookings(state).filter((b) => b.id !== ignoreId).length;

/**
 * Price a booking draft. Only the single best offer applies (offers don't stack),
 * then reward credit.
 */
export function quote(state, d) {
  const s = svc(d.serviceId);
  const extras = d.addOns.map(addOn).filter(Boolean);
  const extrasTotal = extras.reduce((a, x) => a + x.price, 0);
  const offers = [];
  if (!priorBookings(state, d.replaces)) offers.push({ key: 'welcome', label: 'First-visit welcome', pct: 20 });
  if (d.min != null && d.date && isLastMinute(d.date, d.min)) offers.push({ key: 'lastminute', label: 'Last-minute opening', pct: LAST_MINUTE_PCT });
  if (state.membership) offers.push({ key: 'member', label: 'Circle member', pct: 15 });
  if (d.rebook) offers.push({ key: 'rebook', label: 'Rebook reward', pct: 10 });
  const offer = offers.reduce((a, o) => (!a || o.pct > a.pct ? o : a), null);
  const discount = offer ? Math.round(s.price * offer.pct) / 100 : 0;
  const subtotal = s.price + extrasTotal;
  const credit = Math.min(state.credit, subtotal - discount);
  const total = Math.max(0, subtotal - discount - credit);
  return {
    service: s,
    extras,
    subtotal,
    offer,
    discount,
    credit,
    total,
    points: Math.floor(total * multiplier(state)),
    duration: s.duration + extras.reduce((a, x) => a + x.duration, 0),
  };
}
