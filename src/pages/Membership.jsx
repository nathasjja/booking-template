import { useState } from 'react';
import { Crown, Sparkles, X } from 'lucide-react';
import D from '../lib/catalog.js';
import { activeBookings } from '../lib/availability.js';
import { money } from '../lib/format.js';
import { actions, useGuest } from '../store/store.js';
import { Checks, Footer, ICON, Sheet, useToast } from '../components/ui.jsx';

export default function Membership() {
  const g = useGuest();
  const toast = useToast();
  const [leaving, setLeaving] = useState(false);
  const spent = activeBookings(g).reduce((a, b) => a + b.subtotal, 0);

  return (
    <>
      <section className="wrap page-head">
        <span className="label"><Crown {...ICON} width={14} height={14} />{D.spa.name} Circle</span>
        <h1 className="h1">Your monthly reset, handled.</h1>
        <p className="lead">A ritual every month, member pricing on everything, and first pick of the calendar. Pause or cancel anytime.</p>
      </section>
      <section className="wrap">
        <div className="plans">
          {D.memberships.map((m) => {
            const mine = g.membership === m.id;
            return (
              <div className="surface plan" key={m.id} data-featured={!!m.popular}>
                {m.popular && <span className="tag tag-quiet" style={{ justifySelf: 'start' }}>Most chosen</span>}
                <h2 className="h2">{m.name}</h2>
                <div className="price">{money(m.price)}<small> / month</small></div>
                <Checks items={m.perks} />
                {mine ? (
                  <button type="button" className="btn btn-secondary btn-block" onClick={() => setLeaving(true)}>Your plan · Cancel membership</button>
                ) : (
                  <button type="button" className="btn btn-primary btn-block" onClick={() => { actions.joinCircle(m.id); toast('Welcome to the Circle. +200 points', Crown); }}>
                    {g.membership ? `Switch to ${m.name}` : `Join ${m.name}`}
                  </button>
                )}
              </div>
            );
          })}
        </div>
        {spent > 0 && (
          <div className="nudge quiet" style={{ marginTop: 'var(--space-6)' }}>
            <span className="ico-wrap"><Sparkles {...ICON} /></span>
            <p>You've booked <b className="num">{money(spent)}</b> in rituals. As a Circle member you'd have saved about <b className="num">{money(Math.round(spent * 0.15))}</b>, plus a ritual every month.</p>
          </div>
        )}
        <p className="small muted" style={{ marginTop: 'var(--space-4)' }}>Demo: joining doesn't charge a card.</p>
      </section>
      <Footer />
      <Sheet
        open={leaving}
        onClose={() => setLeaving(false)}
        title="Leave the Circle?"
        actions={(
          <>
            <button type="button" className="btn btn-primary" onClick={() => setLeaving(false)}>Stay a member</button>
            <button type="button" className="btn btn-secondary" onClick={() => { actions.leaveCircle(); setLeaving(false); toast('Membership cancelled', X); }}>Leave</button>
          </>
        )}
      >
        <p>You'll lose member pricing and double points. This month's ritual stays valid until the end of the period.</p>
      </Sheet>
    </>
  );
}
