import { createFileRoute, Link } from '@tanstack/react-router';
import { PageTitle } from '@/components/page-title/page-title';
import { usePreferences } from '@/lib/preferences';
import { SHOPS, type Shop } from '@/services/products';
import styles from './index.module.css';

// URL / : step 1, which shop are you in? (the products page sends first-time visitors to the picker)
export const Route = createFileRoute('/_plain/')({
  component: HomePage,
});

function HomePage() {
  const save = usePreferences((state) => state.save);
  const current = usePreferences((state) => state.shop);

  return (
    <section className={styles.page}>
      <PageTitle />
      <h1>Hangi markettesiniz?</h1>
      <p className={styles.lead}>Raftaki ürünleri, kaçınmak istediğiniz katkı maddelerine göre işaretleyelim.</p>
      <nav className={styles.shops} aria-label='Marketler'>
        {(Object.entries(SHOPS) as [Shop, string][]).map(([id, name]) => (
          <Link key={id} to='/urunler' search={{ market: id }} onClick={() => save({ shop: id })}
            className={styles.shop} aria-current={id === current ? 'true' : undefined}>
            {name}
            <span aria-hidden='true'>›</span>
          </Link>
        ))}
      </nav>
      <Link to='/urunler' onClick={() => save({ shop: '' })} className={styles.all}>
        Tüm marketlerde ara
      </Link>
    </section>
  );
}
