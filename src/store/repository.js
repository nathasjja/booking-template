/*
 * Persistence seam.
 * Today the guest's state lives in localStorage on this device. To go live,
 * replace load() and save() with calls to a backend (e.g. Supabase: a `guests`
 * row plus `bookings`, `points_log` and `gifts` tables). Everything above this
 * file (store.js, pages, components) stays the same.
 */
const KEY = 'kriya.state.v2';
const LEGACY_KEY = 'kriya.state.v1';

function referralCode() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 5; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return `KRIYA-${s}`;
}

export function freshState() {
  return {
    user: { name: '', email: '', phone: '' },
    bookings: [],
    points: 150,
    lifetimePoints: 150,
    credit: 0,
    favorites: [],
    membership: null,
    gifts: [],
    waitlist: [],
    referralCode: referralCode(),
    pointsLog: [{ label: 'Welcome gift', pts: 150, at: Date.now() }],
    created: Date.now(),
  };
}

export function load() {
  try {
    // Carries over data from the v1 (vanilla JS) app on the same device.
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem(LEGACY_KEY);
    const saved = raw ? JSON.parse(raw) : null;
    return saved ? { ...freshState(), ...saved } : freshState();
  } catch {
    return freshState();
  }
}

export function save(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* private mode or storage full: keep working in memory */
  }
}
