import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useMatch, useNavigate } from '@tanstack/react-router';
import { usePreferences } from '@/lib/preferences';
import { isShop, type ProductFilters } from '@/services/products';
import BrandMark from '../brand-mark/brand-mark';
import ThemeSwitch from '../darkTheme/switch';
import styles from './tab-bar.module.css';

// Stays at the top while scrolling. Computer: logo, search field, menu, dark/light button. Phone: only the logo's
// picture and the search field, on the product list
export default function TabBar() {
  const { pathname } = useLocation();
  const { shop, groups } = usePreferences();
  const list = useMatch({ from: '/_plain/urunler/', shouldThrow: false }); // undefined = not on the product list
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  // The list as it was left (shop, search, hide): "Ürünler" and the search field go back to that
  const [filters, setFilters] = useState<ProductFilters>({
    market: isShop(shop) ? shop : undefined,
  });
  if (list && list.search !== filters) setFilters(list.search);
  const q = list?.search.q;

  // The field shows what the list shows, also after going back. Not while typing: it would fight the keyboard
  useEffect(() => {
    if (list && input.current && input.current !== document.activeElement)
      input.current.value = q ?? '';
  }, [list, q]);

  // One thing to do there: choose a shop, then what to avoid
  if (pathname === '/' || (pathname === '/kacin' && groups === null)) return null;

  // replace = no history entry per letter; '' removes q from the URL
  const search = (q: string) =>
    navigate({ to: '/urunler', search: { ...filters, q: q || undefined }, replace: !!list });

  return (
    <div className={styles.bar} data-list={!!list} data-searching={!!q}>
      <Link to='/' className={styles.brand} aria-label='YERSEN'>
        <BrandMark size={36} />
        <span>YERSEN</span>
      </Link>
      <nav className={styles.tabs} aria-label='Menü'>
        <Link to='/kacin'>Kaçındıklarım</Link>
        <Link to='/urunler' search={filters} activeOptions={{ includeSearch: false }}>
          Ürünler
        </Link>
        <ThemeSwitch />
      </nav>
      <form
        role='search'
        className={styles.search}
        onSubmit={(e) => {
          e.preventDefault();
          search(input.current!.value);
          input.current!.blur(); // closes the keyboard
        }}
      >
        <label>
          <svg width='25' height='25' viewBox='0 0 24 24' className='icon' aria-hidden='true'>
            <circle cx='11' cy='11' r='6.5' />
            <path d='M16 16l5 5' />
          </svg>
          <input
            ref={input}
            type='search'
            enterKeyHint='search'
            placeholder='Ürün veya marka ara'
            aria-label='Ara'
            defaultValue={q}
            onChange={(e) => search(e.currentTarget.value)}
          />
        </label>
        <button
          type='button'
          className={`round ${styles.close}`}
          aria-label='Aramayı kapat'
          onClick={() => {
            input.current!.value = '';
            search('');
          }}
        >
          <svg width='15' height='15' viewBox='0 0 13 13' className='icon' aria-hidden='true'>
            <path d='M1.5 1.5l10 10M11.5 1.5l-10 10' />
          </svg>
        </button>
      </form>
    </div>
  );
}
