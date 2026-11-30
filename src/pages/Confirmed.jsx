import { Link, useNavigate, useParams } from 'react-router-dom';
import { Award, Calendar, Check, RefreshCw, Share2, Users } from 'lucide-react';
import { svc, therapist } from '../lib/catalog.js';
import { addDays, dayLabel, durLabel, firstName, money, timeLabel } from '../lib/format.js';
import { downloadIcs } from '../lib/device.js';
import { useGuest } from '../store/store.js';
import { Art, ICON, useToast } from '../components/ui.jsx';
import { useShare } from './Rewards.jsx';
import NotFound from './NotFound.jsx';

export default function Confirmed() {
  const { id } = useParams();
  const g = useGuest();
  const toast = useToast();
  const navigate = useNavigate();
  const share = useShare();
  const b = g.bookings.find((x) => x.id === id);
  if (!b) return <NotFound />;
  const s = svc(b.serviceId);
  const t = therapist(b.therapistId);
  const later = addDays(b.date, 28);
  const name = firstName(g.user.name);
  const saved = b.discount + (b.credit || 0);

  return (
    <section className="wrap">
      <div className="confirm">
        <div className="confirm-mark" aria-hidden="true"><Check {...ICON} /></div>
        <h1 className="h1">You're booked{name ? `, ${name}` : ''}.</h1>
        <p className="muted">We've saved your time. Arrive 15 minutes early to settle in with tea.</p>
        <div className="ticket">
          <Art art={s.art} />
          <dl className="ticket-body" style={{ margin: 0 }}>
            <div><dt><small>Ritual</small></dt><dd style={{ margin: 0 }}><b>{s.name}</b></dd></div>
            <div><dt><small>Specialist</small></dt><dd style={{ margin: 0 }}><b>{t.name}</b></dd></div>
            <div><dt><small>When</small></dt><dd style={{ margin: 0 }}><b>{dayLabel(b.date, true)}<br />{timeLabel(b.min)} · {durLabel(b.duration)}</b></dd></div>
            <div><dt><small>Pay at the spa</small></dt><dd style={{ margin: 0 }}><b>{money(b.total)}</b>{saved > 0 && <span className="small muted"> (you saved {money(saved)})</span>}</dd></div>
          </dl>
          <div className="ticket-foot">
            <span><Award {...ICON} />+{b.points} points earned</span>
            <span className="muted">{g.points.toLocaleString()} total</span>
          </div>
        </div>
        <div className="row" style={{ justifyContent: 'center' }}>
          <button type="button" className="btn btn-primary" onClick={() => { downloadIcs(b); toast('Added to your calendar', Calendar); }}>
            <Calendar {...ICON} />Add to calendar
          </button>
          <Link className="btn btn-secondary" to="/me">My rituals</Link>
        </div>
        <div className="nudge offer">
          <span className="ico-wrap"><RefreshCw {...ICON} /></span>
          <p><b>Keep the rhythm.</b> Book the same time on {dayLabel(later, true)} and save 10%.</p>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => navigate(`/book/${b.serviceId}?rebook=1&therapist=${b.therapistId}&date=${later}&min=${b.min}`)}
          >
            Rebook
          </button>
        </div>
        <div className="nudge quiet">
          <span className="ico-wrap"><Users {...ICON} /></span>
          <p><b>Give $25, get 250 points.</b> Share your code <span className="num" style={{ fontWeight: 600 }}>{g.referralCode}</span> with a friend.</p>
          <button type="button" className="btn btn-secondary btn-sm" onClick={share}><Share2 {...ICON} />Share</button>
        </div>
      </div>
    </section>
  );
}
