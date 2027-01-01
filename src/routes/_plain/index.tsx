import { createFileRoute, Link } from '@tanstack/react-router';
import Header from '@/components/header/header';
import { PageTitle } from '@/components/page-title/page-title';
import { usePreferences } from '@/lib/preferences';
import { SHOPS, type Shop } from '@/services/products';
import styles from './index.module.css';

// URL / : which shop are you in? (the products page sends first-time visitors to the picker)
export const Route = createFileRoute('/_plain/')({
  component: HomePage,
});

const COLORS: Record<Shop, { background: string; color: string }> = {
  migros: { background: '#e8590c', color: '#fff' },
  a101: { background: '#0089a0', color: '#fff' },
  carrefoursa: { background: '#0b57b0', color: '#fff' },
  sokmarket: { background: '#ffd21f', color: '#1c1c1e' },
};

function HomePage() {
  const save = usePreferences((state) => state.save);

  return (
    <section className={`page ${styles.home}`}>
      <PageTitle />
      <Header />
      <div>
        <h1 className={styles.title}>Paketin arkasını senin için okuduk</h1>
        <p className='lead'>
          Buğday unu, şeker, bitkisel yağ (<mark>palm</mark>), kakao tozu, emülgatör (
          <mark>soya lesitini</mark>), renklendirici (<mark>karmin</mark>)
        </p>
      </div>
      <div>
        <h2 className={styles.ask}>Hangi markettesin?</h2>
        <nav className={styles.shops} aria-label='Marketler'>
          {(Object.entries(SHOPS) as [Shop, string][]).map(([id, name]) => (
            <Link
              key={id}
              to='/urunler'
              search={{ market: id }}
              onClick={() => save({ shop: id })}
              style={COLORS[id]}
            >
              {name}
              <svg width='9' height='15' viewBox='0 0 9 15' className='icon' aria-hidden='true'>
                <path d='M1.5 1.5l6 6-6 6' />
              </svg>
            </Link>
          ))}
        </nav>
      </div>
    </section>
  );
}
