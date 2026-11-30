import { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Award, Compass, House, Plus, User } from 'lucide-react';
import D from '../lib/catalog.js';
import Logo from '../theme/Logo.jsx';
import { useGuest } from '../store/store.js';
import { ICON } from './ui.jsx';

const SECTION = (path) => {
  if (path === '/') return 'home';
  if (path.startsWith('/explore') || path.startsWith('/service')) return 'explore';
  if (path.startsWith('/book') || path.startsWith('/confirmed')) return 'book';
  if (path.startsWith('/rewards')) return 'rewards';
  if (path.startsWith('/gift')) return 'gift';
  return 'me';
};
const TITLES = { home: 'Book your ritual', explore: 'Treatments', book: 'Book', rewards: 'Rewards', gift: 'Gift cards', me: 'My rituals' };

export default function Layout() {
  const { pathname } = useLocation();
  const g = useGuest();
  const [scrolled, setScrolled] = useState(false);
  const main = useRef(null);
  const first = useRef(true);
  const section = SECTION(pathname);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  // New page: scroll to top, update the title, and move focus for screen readers.
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = `${D.spa.name} · ${TITLES[section]}`;
    if (first.current) first.current = false;
    else main.current?.focus({ preventScroll: true });
  }, [pathname, section]);

  const cur = (key) => (section === key ? 'page' : undefined);

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className={`topbar${scrolled ? ' scrolled' : ''}`}>
        <div className="wrap topbar-inner">
          <Link className="brand" to="/" aria-label={`${D.spa.name} home`}>
            <Logo />
            <span className="brand-word">{D.spa.name.toLowerCase()}</span>
          </Link>
          <nav className="topnav" aria-label="Main">
            <Link to="/" aria-current={cur('home')}>Discover</Link>
            <Link to="/explore" aria-current={cur('explore')}>Treatments</Link>
            <Link to="/rewards" aria-current={cur('rewards')}>Rewards</Link>
            <Link to="/gift" aria-current={cur('gift')}>Gift cards</Link>
            <Link to="/me" aria-current={cur('me')}>My rituals</Link>
          </nav>
          <div className="topbar-actions">
            <Link className="points-pill" to="/rewards" aria-label={`${g.points.toLocaleString()} reward points`}>
              <Award {...ICON} width={18} height={18} />
              {g.points.toLocaleString()} pts
            </Link>
            <Link className="btn btn-primary btn-sm btn-book" to="/book">Book a ritual</Link>
          </div>
        </div>
      </header>

      <main id="main" ref={main} tabIndex={-1}>
        <Outlet />
      </main>

      <nav className="tabbar" aria-label="Main">
        <Link to="/" aria-current={cur('home')}><House {...ICON} /><span>Home</span></Link>
        <Link to="/explore" aria-current={cur('explore')}><Compass {...ICON} /><span>Explore</span></Link>
        <Link to="/book" className="tab-book" aria-current={cur('book')} aria-label="Book a ritual">
          <span className="disc"><Plus {...ICON} /></span>
        </Link>
        <Link to="/rewards" aria-current={cur('rewards')}><Award {...ICON} /><span>Rewards</span></Link>
        <Link to="/me" aria-current={cur('me') || cur('gift')}><User {...ICON} /><span>Me</span></Link>
      </nav>
    </>
  );
}
