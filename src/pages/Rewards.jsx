import { useEffect, useState } from 'react';
import { Award, Cake, Calendar, Check, Copy, Crown, Share2, Star, Users } from 'lucide-react';
import D from '../lib/catalog.js';
import { activeBookings } from '../lib/availability.js';
import { tierFor } from '../lib/pricing.js';
import { money, pad } from '../lib/format.js';
import { copyText } from '../lib/device.js';
import { actions, getState, useGuest } from '../store/store.js';
import { Footer, ICON, SectionHead, useToast } from '../components/ui.jsx';

/** Share the referral code: native share sheet where available, else copy. */
export function useShare() {
  const toast = useToast();
  return async () => {
    const code = getState().referralCode;
    const text = `I love ${D.spa.name}. Use my code ${code} for $25 off your first ritual.`;
    const url = window.location.href.split('#')[0];
    if (navigator.share) {
      try { await navigator.share({ title: D.spa.name, text, url }); } catch { /* cancelled */ }
    } else {
      await copyText(`${text} ${url}`);
      toast('Invite copied. Paste it anywhere.', Copy);
    }
  };
}

const R = 88;
const C = 2 * Math.PI * R;

export default function Rewards() {
  const g = useGuest();
  const toast = useToast();
  const share = useShare();
  const tier = tierFor(g.lifetimePoints);
  const span = tier.next ? tier.next.min - tier.cur.min : 1;
  const prog = tier.next ? Math.min(1, (g.lifetimePoints - tier.cur.min) / span) : 1;
  const [drawn, setDrawn] = useState(false);
  useEffect(() => { const id = setTimeout(() => setDrawn(true), 60); return () => clearTimeout(id); }, []);

  const months = [];
  const d0 = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(d0.getFullYear(), d0.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
    months.push({ label: d.toLocaleDateString('en-US', { month: 'short' }), on: activeBookings(g).some((b) => b.date.slice(0, 7) === key) });
  }

  return (
    <>
      <section className="wrap page-head">
        <span className="label">{D.spa.name} Rewards</span>
        <h1 className="h1">Every visit gives back.</h1>
        <p className="lead">Earn points on every ritual, unlock tiers, and turn points into credit that applies automatically at checkout.</p>
      </section>

      <section className="wrap" style={{ marginTop: 'var(--space-8)' }}>
        <div className="surface rewards-hero">
          <div className="ring">
            <svg viewBox="0 0 200 200" aria-hidden="true">
              <circle className="track" cx="100" cy="100" r={R} />
              <circle className="bar" cx="100" cy="100" r={R} strokeDasharray={C} strokeDashoffset={drawn ? C * (1 - prog) : C} />
            </svg>
            <div className="ring-label"><div><b>{g.points.toLocaleString()}</b><span className="small muted">points</span></div></div>
          </div>
          <div className="stack">
            <span className="label">Your tier</span>
            <h2 className="h1">{tier.cur.name}</h2>
            <p className="muted">
              {tier.next
                ? <><b style={{ color: 'var(--ink)' }} className="num">{(tier.next.min - g.lifetimePoints).toLocaleString()} points</b> to {tier.next.name}: {tier.next.perk.toLowerCase()}.</>
                : <>You've reached our highest tier. {tier.cur.perk}.</>}
            </p>
            <div className="tier-track">
              {D.tiers.map((t) => (
                <span key={t.id} className="tier-chip" data-state={t.id === tier.cur.id ? 'current' : g.lifetimePoints >= t.min ? 'reached' : 'todo'}>
                  {t.name} · {t.min.toLocaleString()}
                </span>
              ))}
            </div>
            {g.credit > 0 && <p className="row small" style={{ gap: 6 }}><Check {...ICON} width={16} height={16} style={{ color: 'var(--sage-deep)' }} />{money(g.credit)} credit ready for your next booking</p>}
            {g.membership && <p className="row small" style={{ gap: 6 }}><Crown {...ICON} width={16} height={16} style={{ color: 'var(--sage-deep)' }} />Circle member · earning double points</p>}
          </div>
        </div>
      </section>

      <section className="wrap section">
        <SectionHead eyebrow="Redeem" title="Turn points into rituals" />
        <div className="redeem">
          {D.rewards.map((r) => {
            const can = g.points >= r.pts;
            return (
              <div className="surface reward" key={r.id}>
                <span className="amt num">{money(r.credit)}</span>
                <span>{r.label}</span>
                <span className="small muted num">{r.pts.toLocaleString()} points</span>
                <div className="meter" aria-hidden="true"><i style={{ width: `${Math.min(100, (g.points / r.pts) * 100)}%` }} /></div>
                <button
                  type="button"
                  className={`btn btn-sm ${can ? 'btn-primary' : 'btn-secondary'}`}
                  disabled={!can}
                  onClick={() => { if (actions.redeem(r.id)) toast(`${money(r.credit)} credit added. It applies at checkout.`, Award); }}
                >
                  {can ? 'Redeem' : `${(r.pts - g.points).toLocaleString()} to go`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <section className="wrap section">
        <SectionHead eyebrow="Earn" title="Ways to earn" />
        <div className="earn-grid">
          {[
            [Calendar, '1 pt per $1', 'On every ritual, more at higher tiers'],
            [Users, '+250', 'When a friend books their first visit'],
            [Star, '+50', 'For rating a completed ritual'],
            [Cake, '+100', 'A birthday gift, every year'],
          ].map(([Icon, big, small]) => (
            <div className="surface earn-card" key={big}>
              <span className="ico-wrap" style={{ background: 'var(--sage-tint)' }}><Icon {...ICON} /></span>
              <b>{big}</b><small>{small}</small>
            </div>
          ))}
        </div>
      </section>

      <section className="wrap section">
        <div className="split">
          <div className="surface">
            <h2 className="h3">Your ritual rhythm</h2>
            <p className="small muted">Months with a visit, over the last half year.</p>
            <div className="rhythm">
              {months.map((m) => (
                <div key={m.label}>
                  <i data-on={m.on}>{m.on && <Check {...ICON} />}</i>
                  {m.label}<span className="visually-hidden">{m.on ? ': visited' : ': no visit'}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="surface" style={{ background: 'var(--blush-tint)', boxShadow: 'none' }}>
            <h2 className="h3">Give $25, get 250 points</h2>
            <p className="small" style={{ color: 'var(--ink)' }}>Friends get $25 off their first ritual. You get 250 points when they visit.</p>
            <div className="refer">
              <span className="code">{g.referralCode}</span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={async () => { await copyText(g.referralCode); toast('Referral code copied', Copy); }}><Copy {...ICON} />Copy</button>
              <button type="button" className="btn btn-primary btn-sm" onClick={share}><Share2 {...ICON} />Share</button>
            </div>
          </div>
        </div>
      </section>

      <section className="wrap section">
        <SectionHead eyebrow="History" title="Points activity" />
        <div className="surface table-wrap">
          <table className="data">
            <thead><tr><th scope="col">Activity</th><th scope="col">Date</th><th scope="col" className="r">Points</th></tr></thead>
            <tbody>
              {g.pointsLog.slice(0, 12).map((l, i) => (
                <tr key={`${l.at}-${i}`}>
                  <td>{l.label}</td>
                  <td className="muted num">{new Date(l.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</td>
                  <td className={`r ${l.pts < 0 ? 'neg' : 'pos'}`}>{l.pts > 0 ? '+' : ''}{l.pts}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <Footer />
    </>
  );
}
