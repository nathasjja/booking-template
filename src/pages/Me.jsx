import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Award, BarChart3, Calendar, ChevronRight, Crown, Gift, Leaf, RefreshCw, Star, Trash2, X } from 'lucide-react';
import { svc, therapist } from '../lib/catalog.js';
import { bookingState } from '../lib/availability.js';
import { tierFor } from '../lib/pricing.js';
import { at, dayLabel, initials, money, relative, timeLabel } from '../lib/format.js';
import { downloadIcs } from '../lib/device.js';
import { actions, useGuest } from '../store/store.js';
import { Art, Empty, Footer, ICON, ServiceCard, Sheet, useToast } from '../components/ui.jsx';

const TABS = ['upcoming', 'past', 'favourites'];

export default function Me() {
  const g = useGuest();
  const toast = useToast();
  const navigate = useNavigate();
  const [tab, setTab] = useState('upcoming');
  const [cancelId, setCancelId] = useState(null);
  const [resetOpen, setResetOpen] = useState(false);

  const all = [...g.bookings].sort((a, b) => at(b.date, b.min) - at(a.date, a.min));
  const upcoming = all.filter((b) => bookingState(b) === 'upcoming').reverse();
  const past = all.filter((b) => bookingState(b) !== 'upcoming');
  const live = all.filter((b) => b.status !== 'cancelled');
  const visits = all.filter((b) => bookingState(b) === 'completed').length;
  const spent = live.reduce((a, b) => a + b.total, 0);
  const saved = live.reduce((a, b) => a + b.discount + (b.credit || 0), 0);
  const tier = tierFor(g.lifetimePoints);
  const cancelling = g.bookings.find((b) => b.id === cancelId);

  const reschedule = (b) => {
    setCancelId(null);
    toast('Pick a new time. Your current one is kept until you confirm.', Calendar);
    navigate(`/book/${b.serviceId}?replaces=${b.id}&therapist=${b.therapistId}&date=${b.date}&addons=${b.addOns.join(',')}`);
  };

  const list = tab === 'upcoming' ? upcoming : tab === 'past' ? past : null;

  return (
    <>
      <section className="wrap">
        <div className="profile">
          <span className="avatar" aria-hidden="true">{initials(g.user.name)}</span>
          <div>
            <span className="label">{tier.cur.name} member{g.membership ? ' · Circle' : ''}</span>
            <h1 className="h1">{g.user.name || 'Your rituals'}</h1>
          </div>
        </div>
        <div className="stats">
          <div className="stat"><small>Visits</small><b>{visits}</b><small>{upcoming.length} upcoming</small></div>
          <div className="stat"><small>Points</small><b>{g.points.toLocaleString()}</b><small>{tier.cur.name} tier</small></div>
          <div className="stat"><small>Saved</small><b>{money(saved)}</b><small>offers and credit</small></div>
          <div className="stat"><small>Spent on you</small><b>{money(spent)}</b><small>all time</small></div>
        </div>
      </section>

      <section className="wrap section">
        <div className="tabs" role="tablist" aria-label="Your bookings">
          {TABS.map((t) => (
            <button key={t} type="button" role="tab" id={`tab-${t}`} aria-controls="me-panel" aria-selected={tab === t} onClick={() => setTab(t)}>
              {t[0].toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
        <div id="me-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} style={{ marginTop: 'var(--space-4)' }}>
          {list ? (
            list.length ? (
              <div className="stack">{list.map((b) => <BookingRow key={b.id} b={b} onCancel={() => setCancelId(b.id)} onReschedule={() => reschedule(b)} />)}</div>
            ) : (
              <Empty title={tab === 'upcoming' ? 'Nothing booked yet' : 'No past rituals yet'} action={<Link className="btn btn-primary btn-sm" to="/book">Book a ritual</Link>}>
                {tab === 'upcoming' ? 'Your next booking is a minute away.' : 'Your history will show here.'}
              </Empty>
            )
          ) : g.favorites.length ? (
            <div className="grid">{g.favorites.map(svc).filter(Boolean).map((s) => <ServiceCard key={s.id} s={s} />)}</div>
          ) : (
            <Empty title="No favourites yet" action={<Link className="btn btn-secondary btn-sm" to="/explore">Explore treatments</Link>}>
              Tap the heart on any treatment to save it here.
            </Empty>
          )}
        </div>
      </section>

      <section className="wrap section">
        <div className="menu">
          <MenuLink to="/membership" Icon={Crown} title="Circle membership" sub={g.membership ? "You're a member. Manage your plan" : 'Monthly ritual and 15% off everything'} />
          <MenuLink to="/gift" Icon={Gift} title="Gift cards" sub={g.gifts.length ? `${g.gifts.length} sent` : 'Send the gift of an exhale'} />
          <MenuLink to="/rewards" Icon={Award} title="Rewards and referrals" sub={`${g.points.toLocaleString()} points · code ${g.referralCode}`} />
          <MenuLink to="/studio" Icon={BarChart3} title="Spa Studio" sub="For owners: today's book, revenue and suggestions" />
          <button type="button" className="danger" onClick={() => setResetOpen(true)}>
            <span className="ico-wrap"><Trash2 {...ICON} /></span>
            <span className="txt">Reset demo data<small>Start fresh as a new guest</small></span>
          </button>
        </div>
      </section>
      <Footer />

      <Sheet
        open={!!cancelling}
        onClose={() => setCancelId(null)}
        title="Cancel this ritual?"
        actions={cancelling && (
          <>
            <button type="button" className="btn btn-secondary" onClick={() => reschedule(cancelling)}>Reschedule instead</button>
            <button type="button" className="btn btn-danger" onClick={() => { actions.cancelBooking(cancelling.id); setCancelId(null); toast('Booking cancelled', X); }}>Cancel booking</button>
          </>
        )}
      >
        {cancelling && (
          <p>
            {svc(cancelling.serviceId).name} on {dayLabel(cancelling.date, true)} at {timeLabel(cancelling.min)}.{' '}
            {at(cancelling.date, cancelling.min) - new Date() < 24 * 36e5
              ? 'This is within 24 hours, so a late-cancellation fee may apply.'
              : "You're inside the free cancellation window."}{' '}
            Rescheduling is always free.
          </p>
        )}
      </Sheet>

      <Sheet
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset demo data?"
        actions={(
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setResetOpen(false)}>Keep my data</button>
            <button type="button" className="btn btn-danger" onClick={() => { actions.reset(); setResetOpen(false); toast('Fresh start', Leaf); navigate('/'); }}>Reset</button>
          </>
        )}
      >
        <p>This clears bookings, points, favourites and your profile on this device. It can't be undone.</p>
      </Sheet>
    </>
  );
}

function MenuLink({ to, Icon, title, sub }) {
  return (
    <Link to={to}>
      <span className="ico-wrap"><Icon {...ICON} /></span>
      <span className="txt">{title}<small>{sub}</small></span>
      <ChevronRight className="chev" {...ICON} />
    </Link>
  );
}

function BookingRow({ b, onCancel, onReschedule }) {
  const navigate = useNavigate();
  const toast = useToast();
  const s = svc(b.serviceId);
  const t = therapist(b.therapistId);
  const state = bookingState(b);
  return (
    <div className="booking-row" data-state={state}>
      <Art art={s.art} />
      <div>
        <h3 className="h3">{s.name}</h3>
        <div className="meta">{dayLabel(b.date)} · {timeLabel(b.min)} · {t.name.split(' ')[0]} · {money(b.total)}</div>
        {state === 'upcoming' && <div className="meta">{relative(b.date, b.min)}</div>}
      </div>
      <div className="acts">
        {state === 'upcoming' && (
          <>
            <button type="button" className="btn btn-secondary btn-sm btn-icon" aria-label="Add to calendar" onClick={() => { downloadIcs(b); toast('Added to your calendar', Calendar); }}><Calendar {...ICON} /></button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onReschedule}>Reschedule</button>
            <button type="button" className="btn btn-quiet btn-sm" onClick={onCancel}>Cancel</button>
          </>
        )}
        {state === 'completed' && (
          <>
            <Rate b={b} />
            <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate(`/book/${b.serviceId}?rebook=1&therapist=${b.therapistId}`)}>
              <RefreshCw {...ICON} />Book again
            </button>
          </>
        )}
        {state === 'cancelled' && <span className="tag tag-danger">Cancelled</span>}
      </div>
    </div>
  );
}

function Rate({ b }) {
  const toast = useToast();
  if (b.rating) {
    return <span className="rate" role="img" aria-label={`You rated ${b.rating} out of 5`}>{[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} tabIndex={-1} aria-hidden="true" data-on={n <= b.rating}><Star {...ICON} /></button>)}</span>;
  }
  return (
    <span className="rate" role="group" aria-label="Rate this ritual for 50 points">
      {[1, 2, 3, 4, 5].map((n) => (
        <button type="button" key={n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => { actions.rateBooking(b.id, n); toast('Thank you. +50 points', Star); }}>
          <Star {...ICON} />
        </button>
      ))}
    </span>
  );
}
