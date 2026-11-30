import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Award, Clock, Plus, Star } from 'lucide-react';
import D, { addOn, mood, svc, therapistsFor } from '../lib/catalog.js';
import { durLabel, money } from '../lib/format.js';
import { multiplier } from '../lib/pricing.js';
import { useGuest } from '../store/store.js';
import { Art, Avatar, CAT_ICON, Checks, FavButton, Footer, ICON, SectionHead, ServiceCard } from '../components/ui.jsx';
import NotFound from './NotFound.jsx';

export default function Service() {
  const { id } = useParams();
  const g = useGuest();
  const s = svc(id);
  if (!s) return <NotFound />;
  const team = therapistsFor(s);
  const pairs = s.pairs.map(addOn).filter(Boolean);
  const related = D.services.filter((x) => x.id !== s.id && x.moods.some((m) => s.moods.includes(m))).slice(0, 3);

  return (
    <>
      <section className="wrap">
        <Link className="back" to="/explore"><ArrowLeft {...ICON} />All treatments</Link>
        <div className="detail">
          <Art art={s.art} className="detail-art" glyph={CAT_ICON[s.category]} />
          <div className="detail-info">
            <span className="label">{s.category} · {s.moods.map((m) => mood(m).label).join(' & ')}</span>
            <h1 className="h1">{s.name}</h1>
            <p className="lead">{s.description}</p>
            <div className="facts">
              <span className="fact"><Clock {...ICON} />{durLabel(s.duration)}</span>
              <span className="fact"><Star {...ICON} />{D.spa.rating} rating</span>
              <span className="fact"><Award {...ICON} />+{Math.floor(s.price * multiplier(g))} points</span>
            </div>
            <Checks items={s.benefits} />
            <div className="detail-cta">
              <span className="price">{money(s.price)}</span>
              <span className="row" style={{ flexWrap: 'nowrap' }}>
                <FavButton id={s.id} />
                <Link className="btn btn-primary" to={`/book/${s.id}`}>Book this ritual <ArrowRight {...ICON} /></Link>
              </span>
            </div>
            <h2 className="label" style={{ marginTop: 'var(--space-4)' }}>Your specialists</h2>
            <div className="people">
              {team.map((t) => (
                <div className="person" key={t.id}>
                  <Avatar person={t} />
                  <span><b>{t.name}</b><small>{t.role} · {t.years} years · {t.rating} rating</small></span>
                </div>
              ))}
            </div>
            {pairs.length > 0 && (
              <>
                <h2 className="label" style={{ marginTop: 'var(--space-4)' }}>Pairs well with</h2>
                <div className="facts">
                  {pairs.map((a) => <span className="fact" key={a.id}><Plus {...ICON} />{a.name} · {money(a.price)}</span>)}
                </div>
              </>
            )}
          </div>
        </div>
      </section>
      {related.length > 0 && (
        <section className="wrap section">
          <SectionHead eyebrow="You may also like" title="Complete the ritual" />
          <div className="grid">{related.map((x) => <ServiceCard key={x.id} s={x} />)}</div>
        </section>
      )}
      <Footer />
    </>
  );
}
