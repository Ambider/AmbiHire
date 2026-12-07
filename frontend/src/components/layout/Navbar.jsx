import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Button from '../common/Button.jsx';
import Logo from '../common/Logo.jsx';
import MaterialIcon from '../common/MaterialIcon.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

const dashboardPaths = {
  CANDIDATE: '/candidate/dashboard',
  RECRUITER: '/recruiter/dashboard',
  SUPER_ADMIN: '/admin/dashboard',
};

const NAV_ITEMS = [
  { label: 'Home', id: 'home' },
  { label: 'About Us', id: 'about' },
  { label: 'Features', id: 'features' },
  { label: 'How It Works', id: 'how-it-works' },
  { label: 'For Candidates', id: 'candidates' },
  { label: 'For Recruiters', id: 'recruiters' },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const onHome = pathname === '/';
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState('');

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 8);
      if (!onHome) {
        setActive('');
        return;
      }
      const y = window.scrollY + 120;
      let current = 'home';
      NAV_ITEMS.forEach(({ id }) => {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= y) current = id;
      });
      setActive(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [onHome]);

  const linkCls = (id) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${active === id ? 'bg-ambi-primary/10 text-ambi-primary' : 'text-ambi-ink hover:text-ambi-primary'}`;

  // On the landing page: smooth in-page scroll. Elsewhere: go to "/#section".
  const NavItem = ({ id, label, className }) =>
    onHome ? (
      <a href={`#${id}`} className={className} onClick={() => setOpen(false)} aria-current={active === id ? 'true' : undefined}>{label}</a>
    ) : (
      <Link to={`/#${id}`} className={className} onClick={() => setOpen(false)}>{label}</Link>
    );

  const authButtons = (cls = '') =>
    user ? (
      <>
        <Button to={dashboardPaths[user.role] || '/'} className={`h-10 px-5 ${cls}`}>Dashboard</Button>
        <button type="button" onClick={logout} className="px-2 text-sm font-medium text-ambi-muted hover:text-ambi-primary">Sign Out</button>
      </>
    ) : (
      <>
        <Button to="/login" variant="secondary" className={`h-10 px-5 ${cls}`}>Login</Button>
        <Button to="/register" className={`h-10 px-5 ${cls}`}>Get Started</Button>
      </>
    );

  return (
    <header className={`sticky top-0 z-50 border-b border-ambi-line bg-white transition-shadow ${scrolled ? 'shadow-float' : ''}`}>
      <div className="mx-auto grid h-16 max-w-site grid-cols-[1fr_auto] items-center px-4 sm:px-6 lg:grid-cols-[1fr_auto_1fr] lg:px-8">
        <div className="justify-self-start"><Logo /></div>
        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map(({ label, id }) => (
            <NavItem key={id} id={id} label={label} className={linkCls(id)} />
          ))}
        </nav>
        <div className="hidden items-center gap-3 justify-self-end lg:flex">{authButtons()}</div>
        <button
          type="button"
          className="flex h-11 w-11 items-center justify-center rounded-lg text-ambi-navy hover:bg-ambi-canvas lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((v) => !v)}
        >
          <MaterialIcon name={open ? 'close' : 'menu'} className="text-[28px]" />
        </button>
      </div>
      {open && (
        <div id="mobile-menu" className="border-t border-ambi-line bg-white px-4 pb-6 pt-3 lg:hidden">
          <nav aria-label="Mobile" className="flex flex-col">
            {NAV_ITEMS.map(({ label, id }) => (
              <NavItem key={id} id={id} label={label} className={`${linkCls(id)} py-3 text-base`} />
            ))}
          </nav>
          <div className="mt-4 flex items-center gap-3">{authButtons('flex-1')}</div>
        </div>
      )}
    </header>
  );
}
