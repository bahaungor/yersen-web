import { useEffect, useRef } from 'react';
import { Link, useLocation, useMatch, useNavigate } from '@tanstack/react-router';
import { usePreferences } from '@/lib/preferences';
import { isShop } from '@/services/products';
import BrandMark from '../brand-mark/brand-mark';
import ThemeSwitch from '../darkTheme/switch';
import styles from './tab-bar.module.css';

// The menu: floats at the bottom on a phone, the top bar on a computer (with the dark/light button). The search circle is a real search field:
// tapping it makes it wide (CSS only), so iPhone opens the keyboard at once
export default function TabBar() {
  const { pathname } = useLocation();
  const { shop, groups } = usePreferences();
  const list = useMatch({ from: '/_plain/urunler/', shouldThrow: false }); // undefined = not on the product list
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const market = isShop(shop) ? shop : undefined;

  // iPhone's keyboard covers the bottom of the page instead of shrinking it: lift the menu above it
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const lift = () => {
      const keyboard = view.scale === 1 ? Math.max(0, window.innerHeight - view.height - view.offsetTop) : 0;
      document.documentElement.style.setProperty('--keyboard', `${keyboard}px`);
    };
    view.addEventListener('resize', lift);
    view.addEventListener('scroll', lift);
    return () => {
      view.removeEventListener('resize', lift);
      view.removeEventListener('scroll', lift);
    };
  }, []);

  // One thing to do there: choose a shop, then what to avoid
  if (pathname === '/' || (pathname === '/kacin' && groups === null)) return null;

  // replace = no history entry per letter; '' removes q from the URL
  const search = (q: string) =>
    navigate({ to: '/urunler', search: { ...(list?.search ?? { market }), q: q || undefined }, replace: !!list });

  return (
    <div className={styles.bar} data-searching={!!list?.search.q}>
      <Link to='/' className={styles.brand}>
        <BrandMark size={36} />
        YERSEN
      </Link>
      <nav className={styles.tabs} aria-label='Menü'>
        <Link to='/kacin'>
          <svg width='25' height='25' viewBox='0 0 24 24' className='icon' aria-hidden='true'>
            <path d='M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2' />
          </svg>
          Kaçındıklarım
        </Link>
        <Link to='/urunler' search={{ market }} activeOptions={{ includeSearch: false }}>
          <svg width='25' height='25' viewBox='0 0 24 24' className='icon' aria-hidden='true'>
            <path d='M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2' />
          </svg>
          Ürünler
        </Link>
        <ThemeSwitch />
      </nav>
      <form role='search' className={styles.search}
        onSubmit={(e) => {
          e.preventDefault(); // results are already there: Enter only closes the keyboard
          input.current?.blur();
        }}>
        <label>
          <svg width='25' height='25' viewBox='0 0 24 24' className='icon' aria-hidden='true'>
            <circle cx='11' cy='11' r='6.5' />
            <path d='M16 16l5 5' />
          </svg>
          <input ref={input} type='search' enterKeyHint='search' placeholder='Ürün veya marka ara' aria-label='Ara'
            defaultValue={list?.search.q}
            onFocus={(e) => search(e.currentTarget.value)} onChange={(e) => search(e.currentTarget.value)} />
        </label>
        <button type='button' className={`round ${styles.close}`} aria-label='Aramayı kapat'
          onClick={(e) => {
            input.current!.value = '';
            search('');
            e.currentTarget.blur();
          }}>
          <svg width='15' height='15' viewBox='0 0 13 13' className='icon' aria-hidden='true'>
            <path d='M1.5 1.5l10 10M11.5 1.5l-10 10' />
          </svg>
        </button>
      </form>
    </div>
  );
}
