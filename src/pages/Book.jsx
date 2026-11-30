/*
 * Booking flow: Time → Enhance → Details.
 * Each step has its own URL (?step=time|enhance|details), so the browser's Back
 * button goes back one step and any step can be deep-linked. The in-progress
 * draft is kept in sessionStorage so a refresh doesn't lose it.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Award, Bell, Check, ChevronRight, CircleAlert, Clock, Crown, Leaf, Moon, Sparkles, Sun, Zap } from 'lucide-react';
import D, { svc, therapist, therapistsFor } from '../lib/catalog.js';
import { isLastMinute, LAST_MINUTE_PCT, slotsFor } from '../lib/availability.js';
import { quote } from '../lib/pricing.js';
import { addDays, dayLabel, durLabel, firstName, money, parseYmd, timeLabel, today } from '../lib/format.js';
import { buzz } from '../lib/device.js';
import { actions, getState, useGuest } from '../store/store.js';
import { Art, Avatar, ICON, useToast } from '../components/ui.jsx';
import NotFound from './NotFound.jsx';

const STEPS = [
  { id: 'time', label: 'Time' },
  { id: 'enhance', label: 'Enhance' },
  { id: 'details', label: 'Details' },
];
const DRAFT_KEY = 'kriya.draft';

function readDraft(serviceId) {
  try {
    const d = JSON.parse(sessionStorage.getItem(DRAFT_KEY));
    return d && d.serviceId === serviceId ? d : null;
  } catch {
    return null;
  }
}

function newDraft(serviceId, params) {
  const u = getState().user;
  const min = params.get('min');
  return {
    serviceId,
    therapistId: params.get('therapist') || 'any',
    date: params.get('date') || null,
    min: min == null ? null : Number(min),
    addOns: (params.get('addons') || '').split(',').filter(Boolean),
    rebook: params.get('rebook') === '1',
    replaces: params.get('replaces') || null,
    name: u.name,
    email: u.email,
    phone: u.phone,
    notes: '',
  };
}

export default function Book() {
  const { id } = useParams();
  if (!id) return <PickService />;
  const s = svc(id);
  if (!s) return <NotFound />;
  return <BookFlow key={id} s={s} />;
}

function PickService() {
  return (
    <>
      <section className="wrap page-head">
        <span className="label">Book a ritual</span>
        <h1 className="h1">What are you in the mood for?</h1>
        <p className="lead">Pick a treatment. You'll choose a time and specialist next.</p>
      </section>
      <section className="wrap" style={{ marginTop: 'var(--space-6)' }}>
        <ul className="pick-list">
          {D.services.map((s) => (
            <li key={s.id}>
              <Link className="pick" to={`/book/${s.id}`}>
                <Art art={s.art} />
                <span className="info"><b>{s.name}</b><small>{s.category} · {durLabel(s.duration)}</small></span>
                <span className="figure">{money(s.price)}</span>
                <ChevronRight {...ICON} />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function BookFlow({ s }) {
  const g = useGuest();
  const toast = useToast();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const startedFromLink = ['date', 'min', 'therapist', 'rebook', 'replaces'].some((k) => params.has(k));
  const [draft, setDraft] = useState(() => (!startedFromLink && readDraft(s.id)) || newDraft(s.id, params));
  const [errors, setErrors] = useState({});
  const errorRef = useRef(null);
  const heading = useRef(null);

  const step = STEPS.some((x) => x.id === params.get('step')) ? params.get('step') : 'time';
  const stepIdx = STEPS.findIndex((x) => x.id === step);
  const patch = (p) => setDraft((d) => ({ ...d, ...p }));

  useEffect(() => {
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch { /* ignore */ }
  }, [draft]);

  // A step can't be reached without a time: send deep links back to step 1.
  useEffect(() => {
    if (step !== 'time' && draft.min == null) goStep('time', true);
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { heading.current?.focus({ preventScroll: true }); window.scrollTo(0, 0); }, [step]);

  // 21 days of availability for the chosen specialist.
  const dates = useMemo(() => Array.from({ length: 21 }, (_, i) => {
    const ds = addDays(today(), i);
    return { ds, n: slotsFor(g, s, ds, draft.therapistId, draft.replaces).length };
  }), [g, s, draft.therapistId, draft.replaces]);

  // Pick the first day with availability if none chosen (or the chosen one is full).
  useEffect(() => {
    if (!draft.date) patch({ date: (dates.find((x) => x.n) || dates[0]).ds });
  }, [draft.date, dates]);

  const date = draft.date || dates[0].ds;
  const slots = slotsFor(g, s, date, draft.therapistId, draft.replaces);
  useEffect(() => {
    if (draft.min != null && !slots.some((x) => x.min === draft.min)) patch({ min: null });
  }, [date, draft.therapistId]); // eslint-disable-line react-hooks/exhaustive-deps

  const q = quote(g, { ...draft, date });
  const t = draft.therapistId !== 'any' ? therapist(draft.therapistId) : null;

  function goStep(next, replace = false) {
    const p = new URLSearchParams();
    if (next !== 'time') p.set('step', next);
    setParams(p, { replace });
  }

  function validate() {
    const e = {};
    if ((draft.name || '').trim().length < 2) e.name = 'Enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((draft.email || '').trim())) e.email = 'Enter an email address like name@example.com.';
    setErrors(e);
    return e;
  }

  function next() {
    if (step === 'time') {
      if (draft.min == null) return;
      goStep('enhance');
    } else if (step === 'enhance') goStep('details');
    else confirm();
  }

  function confirm() {
    const e = validate();
    if (Object.keys(e).length) {
      requestAnimationFrame(() => errorRef.current?.focus());
      return;
    }
    const res = actions.confirmBooking({ ...draft, date });
    if (!res.ok) {
      toast(res.reason === 'too-long' ? 'Your add-ons need more time. Please pick another slot.' : 'That time was just taken. Please pick another.', Clock);
      patch({ min: null });
      goStep('time');
      return;
    }
    buzz();
    try { sessionStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
    navigate(`/confirmed/${res.id}`, { replace: true });
  }

  // Back goes one step back in history when we got here in-app, else to the previous step.
  const back = () => {
    if ((window.history.state?.idx ?? 0) > 0) navigate(-1);
    else goStep(STEPS[Math.max(0, stepIdx - 1)].id, true);
  };

  const canNext = step !== 'time' || draft.min != null;
  const nextLabel = step === 'details' ? `Confirm · ${money(q.total)}` : 'Continue';

  return (
    <section className="wrap book-main">
      <div className="book">
        <div>
          <ol className="steps" aria-label="Booking steps">
            {STEPS.map((x, i) => (
              <li key={x.id} data-state={i < stepIdx ? 'done' : i === stepIdx ? 'current' : 'todo'} aria-current={i === stepIdx ? 'step' : undefined}>
                {i + 1}. {x.label}
              </li>
            ))}
          </ol>

          {step === 'time' && (
            <StepTime {...{ s, draft, patch, dates, date, slots, heading, toast }} />
          )}
          {step === 'enhance' && <StepEnhance {...{ s, draft, patch, heading, member: g.membership }} />}
          {step === 'details' && <StepDetails {...{ draft, patch, errors, setErrors, errorRef, heading }} />}
        </div>

        <aside className="summary surface" aria-label="Booking summary">
          <Art art={s.art} />
          <h2 className="h3">{s.name}</h2>
          <p className="small muted num">
            {draft.min != null ? `${dayLabel(date, true)} · ${timeLabel(draft.min)}` : 'Choose a time'}
            <br />{durLabel(q.duration)} · {t ? `with ${t.name}` : 'any specialist'}
          </p>
          <Lines q={q} />
          <div className="earn"><Award {...ICON} />You'll earn <b className="num">{q.points} points</b></div>
          <div className="stack" style={{ gap: 'var(--space-2)' }}>
            <button type="button" className="btn btn-primary btn-block" disabled={!canNext} onClick={next}>
              {nextLabel}{step !== 'details' && <ArrowRight {...ICON} />}
            </button>
            {stepIdx > 0 && <button type="button" className="btn btn-quiet btn-block" onClick={back}><ArrowLeft {...ICON} />Back</button>}
          </div>
          <p className="policy">Free cancellation up to 24 hours before · Pay at the spa</p>
        </aside>
      </div>

      <div className="mobile-bar">
        {stepIdx > 0 && (
          <button type="button" className="btn btn-quiet btn-icon" aria-label="Back" onClick={back}><ArrowLeft {...ICON} /></button>
        )}
        <div className="sum">
          <small>{draft.min != null ? `${dayLabel(date)} · ${timeLabel(draft.min)}` : 'Select a time'}</small>
          <b>{money(q.total)}{q.offer && <span className="small" style={{ color: 'var(--gold)', marginLeft: 6 }}>−{q.offer.pct}%</span>}</b>
        </div>
        <button type="button" className="btn btn-primary" disabled={!canNext} onClick={next}>
          {step === 'details' ? 'Confirm' : 'Continue'}
        </button>
      </div>
    </section>
  );
}

function Lines({ q }) {
  return (
    <div className="lines">
      <div><span>{q.service.name}</span><span>{money(q.service.price)}</span></div>
      {q.extras.map((a) => <div key={a.id}><span>{a.name}</span><span>{money(a.price)}</span></div>)}
      {q.offer && <div className="disc"><span>{q.offer.label} (−{q.offer.pct}%)</span><span>−{money(q.discount)}</span></div>}
      {q.credit > 0 && <div className="disc"><span>Reward credit</span><span>−{money(q.credit)}</span></div>}
      <div className="total"><span>Total</span><span>{money(q.total)}</span></div>
    </div>
  );
}

const GROUPS = [['Morning', Sun, 0, 720], ['Afternoon', Leaf, 720, 1020], ['Evening', Moon, 1020, 1440]];

function StepTime({ s, draft, patch, dates, date, slots, heading, toast }) {
  const team = therapistsFor(s);
  const maxN = Math.max(1, ...dates.map((x) => x.n));
  const pick = (p) => { buzz(); patch(p); };
  return (
    <>
      <h1 className="h1" ref={heading} tabIndex={-1}>When works for you?</h1>
      <p className="muted" style={{ marginTop: 'var(--space-2)' }}>Live availability. Free cancellation up to 24 hours before.</p>
      <div className="mini-svc">
        <Art art={s.art} />
        <div><b>{s.name}</b><small className="muted num">{durLabel(s.duration)} · {money(s.price)}</small></div>
        <Link className="btn btn-quiet btn-sm" to="/book">Change</Link>
      </div>

      <div className="block">
        <h2 className="label">Specialist</h2>
        <div className="chips" role="group" aria-label="Specialist">
          <button type="button" className="chip" aria-pressed={draft.therapistId === 'any'} onClick={() => pick({ therapistId: 'any' })}>
            <Sparkles {...ICON} />Anyone available
          </button>
          {team.map((t) => (
            <button type="button" key={t.id} className="chip" aria-pressed={draft.therapistId === t.id} onClick={() => pick({ therapistId: t.id })}>
              <Avatar person={t} />{t.name.split(' ')[0]} <span className="rating">{t.rating}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="block">
        <h2 className="label">{parseYmd(date).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h2>
        <div className="datestrip" role="group" aria-label="Date">
          {dates.map((x) => {
            const d = parseYmd(x.ds);
            return (
              <button
                type="button"
                key={x.ds}
                className="date"
                aria-pressed={x.ds === date}
                disabled={!x.n}
                aria-label={`${dayLabel(x.ds, true)}, ${x.n ? `${x.n} times available` : 'fully booked'}`}
                onClick={() => pick({ date: x.ds, min: null })}
              >
                <small>{x.ds === today() ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short' })}</small>
                <b>{d.getDate()}</b>
                <span className="avail" aria-hidden="true"><i style={{ width: `${Math.round((x.n / maxN) * 100)}%` }} /></span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="block">
        <div className="block-title">
          <h2 className="label">{dayLabel(date, true)}</h2>
          <span className="small muted num">{slots.length} times</span>
        </div>
        {slots.length ? GROUPS.map(([label, Icon, from, to]) => {
          const gs = slots.filter((x) => x.min >= from && x.min < to);
          if (!gs.length) return null;
          return (
            <div className="slot-group" key={label}>
              <h3 className="small muted" style={{ display: 'flex', gap: 6, alignItems: 'center', fontWeight: 600 }}><Icon {...ICON} width={16} height={16} />{label}</h3>
              <div className="slots" role="group" aria-label={`${label} times`}>
                {gs.map((x) => {
                  const deal = isLastMinute(date, x.min);
                  return (
                    <button type="button" key={x.min} className="slot" aria-pressed={x.min === draft.min} onClick={() => pick({ min: x.min })}>
                      {timeLabel(x.min)}
                      {deal && <span className="deal">−{LAST_MINUTE_PCT}%<span className="visually-hidden"> last-minute offer</span></span>}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        }) : (
          <div className="empty">
            <h3 className="h3">Fully booked</h3>
            <p>This day is taken. Join the waitlist and we'll text you if a time opens.</p>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => { actions.joinWaitlist(s.id, date); toast("You're on the waitlist. We'll text you.", Bell); }}>
              <Bell {...ICON} />Join waitlist
            </button>
          </div>
        )}
      </div>
    </>
  );
}

function StepEnhance({ s, draft, patch, heading, member }) {
  const suggested = s.pairs;
  const ordered = [...D.addOns].sort((a, b) => suggested.includes(b.id) - suggested.includes(a.id));
  const toggle = (id) => {
    buzz();
    patch({ addOns: draft.addOns.includes(id) ? draft.addOns.filter((x) => x !== id) : [...draft.addOns, id] });
  };
  return (
    <>
      <h1 className="h1" ref={heading} tabIndex={-1}>Add something extra?</h1>
      <p className="muted" style={{ marginTop: 'var(--space-2)' }}>Optional upgrades. Skip this step if you like.</p>
      <div className="block">
        {ordered.map((a) => {
          const on = draft.addOns.includes(a.id);
          return (
            <button type="button" key={a.id} className="addon" aria-pressed={on} onClick={() => toggle(a.id)}>
              <span className="box" aria-hidden="true"><Check {...ICON} /></span>
              <span className="info">
                <b>{a.name} {suggested.includes(a.id) && <span className="tag tag-quiet" style={{ marginLeft: 6 }}>Pairs well</span>}</b>
                <small>{a.note}{a.duration ? ` · +${a.duration} min` : ''}</small>
              </span>
              <span className="price">+{money(a.price)}</span>
            </button>
          );
        })}
      </div>
      {!member && (
        <div className="nudge quiet" style={{ marginTop: 'var(--space-6)' }}>
          <span className="ico-wrap"><Crown {...ICON} /></span>
          <p><b>Circle members save 15%</b> on every booking and get a monthly ritual included.</p>
          <Link className="btn btn-secondary btn-sm" to="/membership">Learn more</Link>
        </div>
      )}
    </>
  );
}

function StepDetails({ draft, patch, errors, setErrors, errorRef, heading }) {
  const has = Object.keys(errors).length > 0;
  const field = (key) => ({
    value: draft[key] || '',
    onChange: (e) => {
      patch({ [key]: e.target.value });
      if (errors[key]) setErrors((x) => { const n = { ...x }; delete n[key]; return n; });
    },
    'aria-invalid': errors[key] ? 'true' : undefined,
    'aria-describedby': errors[key] ? `${key}-err` : undefined,
  });
  const name = firstName(draft.name);
  return (
    <>
      <h1 className="h1" ref={heading} tabIndex={-1}>Almost there{name ? `, ${name}` : ''}.</h1>
      <p className="muted" style={{ marginTop: 'var(--space-2)' }}>Pay at the spa. No card needed to hold your time.</p>
      {has && (
        <div className="error-summary" role="alert" tabIndex={-1} ref={errorRef} style={{ marginTop: 'var(--space-6)' }}>
          <h2>Please check {Object.keys(errors).length === 1 ? 'one field' : 'two fields'}</h2>
          <ul>{Object.entries(errors).map(([k, m]) => <li key={k}><a href={`#f-${k}`} onClick={(e) => { e.preventDefault(); document.getElementById(`f-${k}`)?.focus(); }}>{m}</a></li>)}</ul>
        </div>
      )}
      <form className="form-grid block" noValidate onSubmit={(e) => e.preventDefault()}>
        <div className="field full">
          <label htmlFor="f-name">Full name</label>
          <input className="input" id="f-name" autoComplete="name" {...field('name')} />
          {errors.name && <span className="field-error" id="name-err"><CircleAlert {...ICON} />{errors.name}</span>}
        </div>
        <div className="field">
          <label htmlFor="f-email">Email</label>
          <input className="input" id="f-email" type="email" inputMode="email" autoComplete="email" {...field('email')} />
          {errors.email && <span className="field-error" id="email-err"><CircleAlert {...ICON} />{errors.email}</span>}
        </div>
        <div className="field">
          <label htmlFor="f-phone">Mobile <span className="hint">(optional, for reminders)</span></label>
          <input className="input" id="f-phone" type="tel" inputMode="tel" autoComplete="tel" {...field('phone')} />
        </div>
        <div className="field full">
          <label htmlFor="f-notes">Anything we should know? <span className="hint">(optional)</span></label>
          <textarea className="input" id="f-notes" placeholder="Pressure preference, injuries, allergies, pregnancy…" {...field('notes')} />
        </div>
      </form>
    </>
  );
}
