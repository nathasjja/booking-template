import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Check, Clock, Droplet, Heart, Leaf, Moon, Sparkles, Star, Sun, Waves, Zap,
} from 'lucide-react';
import D, { therapist } from '../lib/catalog.js';
import { dayLabel, durLabel, initials, money, timeLabel } from '../lib/format.js';
import { actions, useGuest } from '../store/store.js';
import { buzz } from '../lib/device.js';
import { LAST_MINUTE_PCT } from '../lib/availability.js';

/* Lucide defaults from the design system: outline, 1.75 stroke. */
export const ICON = { strokeWidth: 1.75, 'aria-hidden': true };
export const MOOD_ICON = { calm: Moon, restore: Leaf, glow: Sun, release: Droplet };
export const CAT_ICON = { Massage: Waves, Facial: Sparkles, Body: Leaf, Thermal: Droplet, Mind: Moon };

export const artStyle = (a) => ({ '--a': a[0], '--b': a[1], '--c': a[2] || a[1] });

export function Art({ art, className = '', glyph: Glyph, children }) {
  return (
    <div className={`art ${className}`} style={artStyle(art)} aria-hidden="true">
      {Glyph && <Glyph className="glyph" {...ICON} />}
      {children}
    </div>
  );
}

export function Avatar({ person, name }) {
  return <span className="avatar" aria-hidden="true">{initials(person ? person.name : name)}</span>;
}

export function Stars({ n = 5, label }) {
  return (
    <span className="stars" role="img" aria-label={label || `${n} out of 5 stars`}>
      {Array.from({ length: n }, (_, i) => <Star key={i} {...ICON} />)}
    </span>
  );
}

export function SectionHead({ eyebrow, title, sub, link }) {
  return (
    <div className="section-head">
      <div>
        {eyebrow && <span className="label">{eyebrow}</span>}
        <h2 className="h2">{title}</h2>
        {sub && <p className="muted">{sub}</p>}
      </div>
      {link && (
        <Link className="link" to={link.to}>
          {link.label} <ArrowRight {...ICON} />
        </Link>
      )}
    </div>
  );
}

export function FavButton({ id }) {
  const g = useGuest();
  const toast = useToast();
  const on = g.favorites.includes(id);
  return (
    <button
      type="button"
      className="fav"
      aria-pressed={on}
      aria-label={on ? 'Remove from favourites' : 'Save to favourites'}
      onClick={() => {
        const now = actions.toggleFavorite(id);
        buzz();
        toast(now ? 'Saved to favourites' : 'Removed from favourites', Heart);
      }}
    >
      <Heart {...ICON} />
    </button>
  );
}

export function ServiceCard({ s }) {
  return (
    <article className="card">
      <Link className="card-link" to={`/service/${s.id}`}>
        <Art art={s.art} glyph={CAT_ICON[s.category]} />
        <div className="card-body">
          <span className="label">{s.category}</span>
          <h3 className="h3">{s.name}</h3>
          <p>{s.short}</p>
          <div className="card-foot">
            <span className="dur"><Clock {...ICON} />{durLabel(s.duration)}</span>
            <span className="figure">{money(s.price)}</span>
          </div>
        </div>
      </Link>
      {s.popular && <span className="tag tag-quiet">Most loved</span>}
      <FavButton id={s.id} />
    </article>
  );
}

export function OpeningCard({ o }) {
  const t = therapist(o.therapistId);
  const now = Math.round(o.service.price * (1 - LAST_MINUTE_PCT / 100));
  return (
    <article className="card opening">
      <Link
        className="card-link stack"
        style={{ gap: 'var(--space-3)' }}
        to={`/book/${o.service.id}?date=${o.date}&min=${o.min}`}
      >
        <div className="opening-top">
          <Art art={o.service.art} className="thumb" />
          <span className="when"><span className="small muted">{dayLabel(o.date)}</span><b>{timeLabel(o.min)}</b></span>
          <span className="tag tag-offer"><Zap {...ICON} />{LAST_MINUTE_PCT}% off</span>
        </div>
        <div>
          <h3 className="h3">{o.service.name}</h3>
          <p className="small muted">{durLabel(o.service.duration)} · with {t.name.split(' ')[0]}</p>
        </div>
        <div className="price-row">
          <span><span className="was">{money(o.service.price)}</span><span className="now">{money(now)}</span></span>
          <span className="link" aria-hidden="true">Book <ArrowRight {...ICON} /></span>
        </div>
      </Link>
    </article>
  );
}

export function Checks({ items }) {
  return (
    <ul className="checks">
      {items.map((p) => (
        <li key={p}><Check {...ICON} /><span>{p}</span></li>
      ))}
    </ul>
  );
}

export function Footer() {
  return (
    <footer className="wrap">
      <div className="footer">
        <div>
          <span className="brand-word" style={{ color: 'var(--ink)' }}>{D.spa.name.toLowerCase()}</span>
          <p style={{ marginTop: 8, maxWidth: 320 }}>{D.spa.tagline}. Slow down, come back to yourself.</p>
        </div>
        <div>
          <h2>Visit</h2>
          <p>{D.spa.address}</p>
          <p>{D.spa.city}</p>
          <p>Daily {timeLabel(D.spa.open)} to {timeLabel(D.spa.close)}</p>
          <p><a href={`tel:${D.spa.phone.replace(/[^\d+]/g, '')}`}>{D.spa.phone}</a></p>
        </div>
        <div>
          <h2>Explore</h2>
          <p><Link to="/membership">Circle membership</Link></p>
          <p><Link to="/gift">Gift cards</Link></p>
          <p><Link to="/rewards">Rewards</Link></p>
          <p><Link to="/studio">For spa owners</Link></p>
        </div>
      </div>
    </footer>
  );
}

export function Empty({ title, children, action }) {
  return (
    <div className="empty">
      <h3 className="h3">{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

/* --- Toasts ---------------------------------------------------------------- */
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((msg, Icon = Sparkles) => {
    const id = Math.random().toString(36).slice(2);
    setItems((xs) => [...xs, { id, msg, Icon }]);
    setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), 3200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map(({ id, msg, Icon }) => (
          <div className="toast" key={id}><Icon {...ICON} /><span>{msg}</span></div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* --- Sheet (native <dialog>: focus trap, Escape and inert background for free) --- */
export function Sheet({ open, onClose, title, children, actions: footer }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby="sheet-title"
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
    >
      {open && (
        <>
          <h2 id="sheet-title">{title}</h2>
          {children}
          <div className="sheet-actions">{footer}</div>
        </>
      )}
    </dialog>
  );
}
