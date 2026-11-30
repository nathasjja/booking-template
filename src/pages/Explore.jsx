import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import D, { mood as moodOf } from '../lib/catalog.js';
import { Empty, Footer, ICON, MOOD_ICON, ServiceCard } from '../components/ui.jsx';

export default function Explore() {
  const [params, setParams] = useSearchParams();
  const mood = params.get('mood') || '';
  const cat = params.get('cat') || '';
  const [term, setTerm] = useState(params.get('q') || '');

  // Keep the search in the URL (shareable, survives back) without a history entry per keystroke.
  useEffect(() => {
    const id = setTimeout(() => {
      const next = new URLSearchParams(params);
      if (term) next.set('q', term);
      else next.delete('q');
      if (next.toString() !== params.toString()) setParams(next, { replace: true });
    }, 200);
    return () => clearTimeout(id);
  }, [term]); // eslint-disable-line react-hooks/exhaustive-deps

  const q = term.trim().toLowerCase();
  const list = D.services.filter((s) => {
    if (mood && !s.moods.includes(mood)) return false;
    if (cat && s.category !== cat) return false;
    if (q && !`${s.name} ${s.short} ${s.category}`.toLowerCase().includes(q)) return false;
    return true;
  });
  const m = moodOf(mood);
  const withQ = (extra) => {
    const p = new URLSearchParams(extra);
    if (term) p.set('q', term);
    const s = p.toString();
    return `/explore${s ? `?${s}` : ''}`;
  };

  return (
    <>
      <section className="wrap page-head">
        <span className="label">Treatments</span>
        <h1 className="h1">{m ? `Rituals to ${m.label.toLowerCase()}` : 'Find your ritual'}</h1>
        <p className="lead">
          {m ? `${m.line}. Treatments chosen for how you want to feel.` : 'Massage, skin, body, thermal and mind. Every treatment includes tea, a robe and time in our quiet lounge.'}
        </p>
      </section>
      <section className="wrap" style={{ marginTop: 'var(--space-6)' }}>
        <div className="search">
          <Search {...ICON} />
          <label className="visually-hidden" htmlFor="q">Search treatments</label>
          <input id="q" className="input" type="search" placeholder="Search massages, facials, sauna…" value={term} onChange={(e) => setTerm(e.target.value)} />
        </div>
        <div className="chips" style={{ marginTop: 'var(--space-4)' }} role="group" aria-label="Filter treatments">
          <Link className="chip" to={withQ({})} aria-current={!mood && !cat ? 'true' : undefined}>All</Link>
          {D.moods.map((x) => {
            const Icon = MOOD_ICON[x.id];
            return <Link key={x.id} className="chip" to={withQ({ mood: x.id })} aria-current={mood === x.id ? 'true' : undefined}><Icon {...ICON} />{x.label}</Link>;
          })}
          {D.categories.map((c) => (
            <Link key={c} className="chip" to={withQ({ cat: c })} aria-current={cat === c ? 'true' : undefined}>{c}</Link>
          ))}
        </div>
      </section>
      <section className="wrap" style={{ marginTop: 'var(--space-6)' }}>
        <p className="visually-hidden" aria-live="polite">{list.length} treatments</p>
        {list.length ? (
          <div className="grid">{list.map((s) => <ServiceCard key={s.id} s={s} />)}</div>
        ) : (
          <Empty title="Nothing matches yet." action={<Link className="btn btn-secondary btn-sm" to="/explore" onClick={() => setTerm('')}>Show everything</Link>}>
            Try a different word or feeling.
          </Empty>
        )}
      </section>
      <Footer />
    </>
  );
}
