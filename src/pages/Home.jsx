import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Award, Calendar, Crown, Gift, RefreshCw, Star, User, Zap } from 'lucide-react';
import D, { svc, therapist } from '../lib/catalog.js';
import { activeBookings, bookingState, LAST_MINUTE_HOURS, LAST_MINUTE_PCT, openings } from '../lib/availability.js';
import { priorBookings, tierFor } from '../lib/pricing.js';
import { at, dayLabel, firstName, greeting, money, nowMin, relative, timeLabel } from '../lib/format.js';
import { downloadIcs } from '../lib/device.js';
import { useGuest } from '../store/store.js';
import { Art, Checks, Footer, ICON, MOOD_ICON, OpeningCard, SectionHead, ServiceCard, Stars, artStyle, useToast } from '../components/ui.jsx';

export default function Home() {
  const g = useGuest();
  const toast = useToast();
  const navigate = useNavigate();
  const name = firstName(g.user.name);
  const opens = openings(g, 8);
  const featured = opens[0];
  const live = activeBookings(g);
  const upcoming = live.filter((b) => bookingState(b) === 'upcoming').sort((a, b) => at(a.date, a.min) - at(b.date, b.min))[0];
  const lastDone = live.filter((b) => bookingState(b) === 'completed').sort((a, b) => at(b.date, b.min) - at(a.date, a.min))[0];
  const nm = nowMin();
  const hours = nm < D.spa.open ? `Opens today at ${timeLabel(D.spa.open)}`
    : nm < D.spa.close ? `Open today until ${timeLabel(D.spa.close)}`
    : `Opens tomorrow at ${timeLabel(D.spa.open)}`;
  const tier = tierFor(g.lifetimePoints);
  const plan = D.memberships[0];

  return (
    <>
      <section className="wrap hero">
        <div className="hero-panel">
          <div className="hero-copy">
            <span className="label">{greeting()}{name ? `, ${name}` : ''}</span>
            <h1 className="display">Slow down. Come back to yourself.</h1>
            <p className="lead">Massage, facials, thermal rituals and stillness. Booked in under a minute, rewarded every visit.</p>
            <div className="hero-ctas">
              <Link className="btn btn-primary" to="/book">Book a ritual <ArrowRight {...ICON} /></Link>
              <Link className="btn btn-secondary" to="/explore">Explore treatments</Link>
            </div>
            <div className="hero-proof">
              <span><Star {...ICON} style={{ color: 'var(--gold)', fill: 'currentColor' }} />{D.spa.rating} from {D.spa.reviewCount.toLocaleString()} guests</span>
              <span><span className="live-dot" aria-hidden="true" />{hours}</span>
            </div>
          </div>
          <div className="art hero-art" style={artStyle(['#E7DCCB', '#A9BFAE', '#3F6654'])}>
            {featured && (
              <Link className="hero-float" to={`/book/${featured.service.id}?date=${featured.date}&min=${featured.min}`}>
                <span className="tag tag-offer" style={{ justifySelf: 'start' }}><Zap {...ICON} />Just opened · {LAST_MINUTE_PCT}% off</span>
                <b className="h3">{featured.service.name}</b>
                <div className="row">
                  <span className="small muted num">{dayLabel(featured.date)}, {timeLabel(featured.min)}</span>
                  <span className="num"><span className="was">{money(featured.service.price)}</span><span className="now">{money(Math.round(featured.service.price * (1 - LAST_MINUTE_PCT / 100)))}</span></span>
                </div>
              </Link>
            )}
          </div>
        </div>
      </section>

      {upcoming ? (
        <UpcomingSpotlight b={upcoming} onIcs={() => { downloadIcs(upcoming); toast('Added to your calendar', Calendar); }} />
      ) : lastDone ? (
        <section className="wrap" style={{ marginTop: 'var(--space-6)' }}>
          <div className="nudge offer">
            <span className="ico-wrap"><RefreshCw {...ICON} /></span>
            <p>It's been a while since your <b>{svc(lastDone.serviceId).name}</b>. Rebook today and save 10%.</p>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate(`/book/${lastDone.serviceId}?rebook=1&therapist=${lastDone.therapistId}`)}>Rebook</button>
          </div>
        </section>
      ) : !priorBookings(g) ? (
        <section className="wrap" style={{ marginTop: 'var(--space-6)' }}>
          <div className="nudge offer">
            <span className="ico-wrap"><Gift {...ICON} /></span>
            <p><b>Welcome to {D.spa.name}.</b> Your first ritual is 20% off, applied automatically. 150 bonus points are already in your account.</p>
            <Link className="btn btn-primary btn-sm" to="/book">Book your first</Link>
          </div>
        </section>
      ) : null}

      <section className="wrap section">
        <div className="section-head"><div><span className="label">Find your ritual</span><h2 className="voice">How do you want to feel?</h2></div></div>
        <div className="moods">
          {D.moods.map((m) => {
            const Icon = MOOD_ICON[m.id];
            return (
              <Link className="mood" key={m.id} to={`/explore?mood=${m.id}`}>
                <span className="swatch art" style={artStyle(m.art)} aria-hidden="true" />
                <span className="mood-ico"><Icon {...ICON} /></span>
                <div><h3 className="h3">{m.label}</h3><p>{m.line}</p></div>
                <ArrowUpRight {...ICON} width={18} height={18} style={{ position: 'absolute', right: 16, bottom: 16, color: 'var(--stone)' }} />
              </Link>
            );
          })}
        </div>
      </section>

      {opens.length > 0 && (
        <section className="wrap section" id="openings">
          <SectionHead eyebrow="Live now" title="Last-minute openings" sub={`Cancellations and free chairs in the next ${LAST_MINUTE_HOURS} hours, at ${LAST_MINUTE_PCT}% off.`} />
          <div className="rail">{opens.map((o) => <OpeningCard key={o.service.id} o={o} />)}</div>
        </section>
      )}

      <section className="wrap section">
        <SectionHead eyebrow="Signature" title="Our most-loved rituals" link={{ to: '/explore', label: 'See all' }} />
        <div className="grid grid-4">{D.services.filter((s) => s.popular).map((s) => <ServiceCard key={s.id} s={s} />)}</div>
      </section>

      <section className="wrap section">
        <div className="banner">
          <div className="copy">
            <span className="label"><Crown {...ICON} width={14} height={14} />{D.spa.name} Circle</span>
            <h2 className="h2">Make wellness a monthly ritual.</h2>
            <p>One 60-minute ritual every month, 15% off everything else and double points, from {money(plan.price)} a month. Cancel anytime.</p>
            <div><Link className="btn btn-primary" to="/membership" style={{ marginTop: 'var(--space-2)' }}>{g.membership ? 'Manage membership' : 'Join the Circle'}</Link></div>
          </div>
          <Checks items={plan.perks} />
        </div>
      </section>

      <section className="wrap section">
        <SectionHead eyebrow="Kind words" title="Guests keep coming back" />
        <div className="rail">
          {D.reviews.map((r) => (
            <figure className="review" key={r.name}>
              <Stars />
              <blockquote>“{r.text}”</blockquote>
              <figcaption><b style={{ color: 'var(--ink)' }}>{r.name}</b> · {r.service}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="wrap section">
        <div className="split">
          <Link className="promo blush" to="/gift">
            <span className="label"><Gift {...ICON} width={14} height={14} />Gift cards</span>
            <h3 className="h2">The gift of an exhale.</h3>
            <p>Send a digital gift card in seconds, for birthdays, thank-yous and last-minute saves.</p>
            <span className="btn btn-secondary">Send a gift</span>
          </Link>
          <Link className="promo sage" to="/rewards">
            <span className="label"><Award {...ICON} width={14} height={14} />Rewards</span>
            <h3 className="h2 num">{g.points.toLocaleString()} points and counting.</h3>
            <p>
              {tier.next
                ? `${(tier.next.min - g.lifetimePoints).toLocaleString()} points until ${tier.next.name}: ${tier.next.perk.toLowerCase()}.`
                : `You're ${tier.cur.name}, our highest tier.`} Refer a friend for +250.
            </p>
            <span className="btn btn-secondary">View rewards</span>
          </Link>
        </div>
      </section>
      <Footer />
    </>
  );
}

function UpcomingSpotlight({ b, onIcs }) {
  const s = svc(b.serviceId);
  const t = therapist(b.therapistId);
  return (
    <section className="wrap" style={{ marginTop: 'var(--space-6)' }}>
      <div className="nudge">
        <Art art={s.art} className="thumb" />
        <div style={{ flex: '1 1 240px', display: 'grid', gap: 2 }}>
          <span className="label">Your next ritual · {relative(b.date, b.min)}</span>
          <b className="h3">{s.name}</b>
          <span className="small muted num"><Calendar {...ICON} width={14} height={14} style={{ display: 'inline', verticalAlign: '-2px' }} /> {dayLabel(b.date, true)}, {timeLabel(b.min)} · <User {...ICON} width={14} height={14} style={{ display: 'inline', verticalAlign: '-2px' }} /> {t.name}</span>
        </div>
        <div className="row">
          <button type="button" className="btn btn-secondary btn-sm" onClick={onIcs}><Calendar {...ICON} />Add to calendar</button>
          <Link className="btn btn-quiet btn-sm" to="/me">Manage</Link>
        </div>
      </div>
    </section>
  );
}
