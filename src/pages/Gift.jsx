import { useRef, useState } from 'react';
import { CircleAlert, Gift as GiftIcon } from 'lucide-react';
import D from '../lib/catalog.js';
import { money } from '../lib/format.js';
import { actions, useGuest } from '../store/store.js';
import { Footer, ICON, artStyle, useToast } from '../components/ui.jsx';

const DESIGNS = [
  { name: 'Clay', art: ['#D9A894', '#A9665A', '#5E2F33'] },
  { name: 'Sage', art: ['#9DBFA8', '#5F8C6E', '#22362A'] },
  { name: 'Dusk', art: ['#ABA2D6', '#776BB0', '#3D3566'] },
  { name: 'Amber', art: ['#E8B98F', '#C58757', '#7A4428'] },
];
const AMOUNTS = [50, 100, 150, 250, 400];

function hint(n) {
  const fit = [...D.services].filter((s) => s.price <= n).sort((a, b) => b.price - a.price)[0];
  if (!fit) return 'A good start toward any ritual.';
  return `Covers a ${fit.name} (${money(fit.price)})${n - fit.price >= 15 ? ' with room for an add-on.' : '.'}`;
}

export default function Gift() {
  const g = useGuest();
  const toast = useToast();
  const [gift, setGift] = useState({ amount: 100, design: 0, to: '', from: g.user.name || '', msg: '' });
  const [err, setErr] = useState('');
  const toRef = useRef(null);
  const set = (p) => setGift((x) => ({ ...x, ...p }));

  const send = () => {
    if (!gift.to.trim()) {
      setErr('Enter who the gift is for.');
      toRef.current?.focus();
      return;
    }
    actions.sendGift({ amount: gift.amount, to: gift.to.trim(), from: gift.from.trim(), msg: gift.msg.trim() });
    toast(`Gift card on its way to ${gift.to.trim()}`, GiftIcon);
    setGift((x) => ({ ...x, to: '', msg: '' }));
  };

  return (
    <>
      <section className="wrap page-head">
        <span className="label">Gift cards</span>
        <h1 className="h1">Give the gift of an exhale.</h1>
        <p className="lead">Delivered instantly by email or text. Redeemable for any ritual, and it never expires.</p>
      </section>
      <section className="wrap">
        <div className="gift">
          <div className="gift-preview">
            <div className="giftcard art" style={artStyle(DESIGNS[gift.design].art)} role="img" aria-label={`Preview: ${money(gift.amount)} gift card for ${gift.to || 'someone special'}`}>
              <div className="top"><span className="brand-word">{D.spa.name.toLowerCase()}</span><GiftIcon {...ICON} /></div>
              <div>
                <div className="amt">{money(gift.amount)}</div>
                <div className="to">For {gift.to || 'someone special'}{gift.from ? ` · from ${gift.from}` : ''}</div>
                {gift.msg && <div className="msg">“{gift.msg}”</div>}
              </div>
            </div>
          </div>
          <div className="stack" style={{ gap: 'var(--space-6)' }}>
            <div className="stack" style={{ gap: 'var(--space-3)' }}>
              <h2 className="label">Design</h2>
              <div className="designs" role="group" aria-label="Card design">
                {DESIGNS.map((d, i) => (
                  <button type="button" key={d.name} className="design art" style={artStyle(d.art)} aria-pressed={gift.design === i} aria-label={d.name} onClick={() => set({ design: i })} />
                ))}
              </div>
            </div>
            <div className="stack" style={{ gap: 'var(--space-3)' }}>
              <h2 className="label">Amount</h2>
              <div className="chips" role="group" aria-label="Amount">
                {AMOUNTS.map((n) => (
                  <button type="button" key={n} className="chip num" aria-pressed={gift.amount === n} onClick={() => set({ amount: n })}>{money(n)}</button>
                ))}
              </div>
              <p className="small muted">{hint(gift.amount)}</p>
            </div>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="g-to">To</label>
                <input
                  id="g-to" ref={toRef} className="input" value={gift.to} autoComplete="off"
                  aria-invalid={err ? 'true' : undefined} aria-describedby={err ? 'g-to-err' : undefined}
                  onChange={(e) => { set({ to: e.target.value }); setErr(''); }}
                />
                {err && <span className="field-error" id="g-to-err"><CircleAlert {...ICON} />{err}</span>}
              </div>
              <div className="field">
                <label htmlFor="g-from">From</label>
                <input id="g-from" className="input" value={gift.from} autoComplete="name" onChange={(e) => set({ from: e.target.value })} />
              </div>
              <div className="field full">
                <label htmlFor="g-msg">Message <span className="hint">(optional, up to 140 characters)</span></label>
                <textarea id="g-msg" className="input" maxLength={140} placeholder="You deserve a slow afternoon." value={gift.msg} onChange={(e) => set({ msg: e.target.value })} />
              </div>
            </div>
            <button type="button" className="btn btn-primary btn-block" onClick={send}><GiftIcon {...ICON} />Send {money(gift.amount)} gift card</button>
            <p className="policy">Demo: no payment is taken.</p>
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
}
