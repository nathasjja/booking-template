/*
 * Spa Studio: the owner's view. Sample data from the availability simulation,
 * blended with bookings made in this app.
 */
import { BarChart3, Crown, RefreshCw, Sparkles, Zap } from 'lucide-react';
import D, { svc, therapist } from '../lib/catalog.js';
import { activeBookings, openings, synthBusy, works } from '../lib/availability.js';
import { addDays, dayLabel, hash, money, nowMin, parseYmd, timeLabel, today } from '../lib/format.js';
import { useGuest } from '../store/store.js';
import { Empty, Footer, ICON } from '../components/ui.jsx';

const CLIENTS = ['Olivia P.', 'Noah K.', 'Ava L.', 'Liam W.', 'Sophia G.', 'Mia R.', 'Ethan B.', 'Isla M.', 'Lucas F.', 'Zara H.', 'Jonah D.', 'Nina S.'];

function dayStats(g, dateStr) {
  let total = 0;
  let busy = 0;
  D.therapists.forEach((t) => {
    if (!works(t, dateStr)) return;
    for (let m = D.spa.open; m < D.spa.close; m += 30) {
      total++;
      if (synthBusy(t.id, dateStr, m)) busy++;
    }
  });
  const own = activeBookings(g).filter((b) => b.date === dateStr);
  const ownBlocks = own.reduce((a, b) => a + Math.ceil(b.duration / 30), 0);
  const revenue = busy * D.spa.avgRevenuePerHalfHour + own.reduce((a, b) => a + b.total, 0);
  return { total, busy: busy + ownBlocks, occ: total ? Math.min(1, (busy + ownBlocks) / total) : 0, revenue, own: own.length };
}

function scheduleFor(g, dateStr) {
  const appts = [];
  D.therapists.forEach((t) => {
    if (!works(t, dateStr)) return;
    const options = D.services.filter((s) => t.skills.includes(s.category));
    let m = D.spa.open;
    while (m < D.spa.close) {
      if (synthBusy(t.id, dateStr, m)) {
        const start = m;
        let blocks = 0;
        while (m < D.spa.close && synthBusy(t.id, dateStr, m) && blocks < 3) { m += 30; blocks++; }
        const h = hash(t.id + dateStr + start);
        appts.push({ key: `${t.id}-${start}`, min: start, end: start + blocks * 30, t, s: options[h % options.length], client: CLIENTS[h % CLIENTS.length], app: false });
      } else m += 30;
    }
  });
  activeBookings(g).filter((b) => b.date === dateStr).forEach((b) => {
    appts.push({ key: b.id, min: b.min, end: b.min + b.duration, t: therapist(b.therapistId), s: svc(b.serviceId), client: g.user.name || 'App guest', app: true });
  });
  return appts.sort((a, b) => a.min - b.min);
}

export default function Studio() {
  const g = useGuest();
  const td = today();
  const s0 = dayStats(g, td);
  const week = Array.from({ length: 7 }, (_, i) => { const ds = addDays(td, i); return { ds, st: dayStats(g, ds) }; });
  const weekRev = week.reduce((a, w) => a + w.st.revenue, 0);
  const low = week.slice(1).reduce((a, w) => (!a || w.st.occ < a.st.occ ? w : a), null);
  const sched = scheduleFor(g, td);
  const nm = nowMin();
  const opens = openings(g, 20).filter((o) => o.date === td).length;
  const gifts = g.gifts.reduce((a, x) => a + x.amount, 0);
  const onToday = D.therapists.filter((t) => works(t, td)).length;
  const wd = (ds) => (ds === td ? 'Today' : parseYmd(ds).toLocaleDateString('en-US', { weekday: 'short' }));

  return (
    <>
      <section className="wrap page-head">
        <span className="label"><BarChart3 {...ICON} width={14} height={14} />Spa Studio</span>
        <h1 className="h1">Today at a glance.</h1>
        <p className="lead">Your book, your revenue and what to do next. Sample data, plus bookings made in this app.</p>
      </section>
      <section className="wrap">
        <div className="kpis">
          <div className="stat"><small>Revenue today</small><b>{money(Math.round(s0.revenue))}</b><small>{money(Math.round(weekRev))} booked, next 7 days</small></div>
          <div className="stat"><small>Appointments</small><b>{sched.length}</b><small>{s0.own ? `${s0.own} booked in the app` : `across ${onToday} specialists`}</small></div>
          <div className="stat"><small>Occupancy</small><b>{Math.round(s0.occ * 100)}%</b><small>{s0.total - s0.busy} half-hours still open</small></div>
          <div className="stat"><small>Rebook rate</small><b>64%</b><small>{gifts ? `${money(gifts)} in gift cards sold` : 'guests rebooking within 6 weeks'}</small></div>
        </div>

        <div className="studio-grid">
          <div className="surface">
            <h2 className="h3">Occupancy, next 7 days</h2>
            <p className="small muted">Share of specialist time booked each day. The darkest bar is the quietest day.</p>
            <div className="bars" role="img" aria-label={`Occupancy for the next 7 days: ${week.map((w) => `${wd(w.ds)} ${Math.round(w.st.occ * 100)}%`).join(', ')}`} style={{ marginLeft: 32 }}>
              {[25, 50, 75].map((x) => <div key={x} className="gridline" style={{ bottom: `${x}%` }}><span>{x}%</span></div>)}
              {week.map((w) => {
                const pct = Math.round(w.st.occ * 100);
                return (
                  <div className="bar-col" key={w.ds} data-low={!!low && w.ds === low.ds}>
                    <span className="val">{pct}%</span>
                    <div className="bar" style={{ height: `${pct}%` }} />
                  </div>
                );
              })}
            </div>
            <div className="bar-x" aria-hidden="true" style={{ marginLeft: 32 }}>{week.map((w) => <span key={w.ds}>{wd(w.ds)}</span>)}</div>
            <details className="table-view">
              <summary>View as table</summary>
              <div className="table-wrap">
                <table className="data">
                  <thead><tr><th scope="col">Day</th><th scope="col" className="r">Occupancy</th><th scope="col" className="r">Revenue</th></tr></thead>
                  <tbody>{week.map((w) => <tr key={w.ds}><td>{dayLabel(w.ds)}</td><td className="r">{Math.round(w.st.occ * 100)}%</td><td className="r">{money(Math.round(w.st.revenue))}</td></tr>)}</tbody>
                </table>
              </div>
            </details>
          </div>
          <div className="surface">
            <h2 className="h3">Suggestions</h2>
            <p className="small muted">Small moves that fill the book.</p>
            <div style={{ marginTop: 'var(--space-3)' }}>
              {low && <Insight Icon={Zap}><b>{dayLabel(low.ds)} is only {Math.round(low.st.occ * 100)}% booked.</b> Send a midweek 15% offer to guests who haven't visited lately.</Insight>}
              <Insight Icon={Sparkles}><b>{opens} last-minute openings</b> are live in the app at 20% off, turning empty chairs into revenue.</Insight>
              <Insight Icon={RefreshCw}><b>Rebook prompts</b> appear on every confirmation, so guests can lock in their next visit at checkout.</Insight>
              <Insight Icon={Crown}><b>Circle members</b> are your steadiest revenue. Keep the membership banner on the home screen.</Insight>
            </div>
          </div>
        </div>

        <div className="surface" style={{ marginTop: 'var(--space-6)' }}>
          <h2 className="h3">Today's schedule</h2>
          <p className="small muted">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
          {sched.length ? (
            <div className="schedule">
              {sched.map((a) => (
                <div className="appt" key={a.key} data-past={a.end < nm} data-app={a.app}>
                  <time>{timeLabel(a.min)}</time>
                  <span className="rail-c" aria-hidden="true" />
                  <div><b>{a.client} · {a.s.name}</b><small>with {a.t.name} · until {timeLabel(a.end)}</small></div>
                  {a.app ? <span className="tag tag-quiet">App</span> : <span />}
                </div>
              ))}
            </div>
          ) : <Empty title="A quiet day">No appointments scheduled.</Empty>}
        </div>
      </section>
      <Footer />
    </>
  );
}

function Insight({ Icon, children }) {
  return (
    <div className="insight">
      <span className="ico-wrap" style={{ background: 'var(--sage-tint)' }}><Icon {...ICON} /></span>
      <p className="small" style={{ alignSelf: 'center' }}>{children}</p>
    </div>
  );
}
