import type { Ref } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { createFileRoute, Link, redirect } from '@tanstack/react-router';
import Header from '@/components/header/header';
import { PageTitle } from '@/components/page-title/page-title';
import { Photo } from '@/components/photo/photo';
import { Switch } from '@/components/switch/switch';
import { usePreferences } from '@/lib/preferences';
import { isShop, productsQuery, SHOPS, type ProductFilters } from '@/services/products';
import { price, productName } from './-format';
import styles from './urunler.module.css';

// URL /urunler?q=cips&market=migros&gizle=true : products marked by your list (public, no login).
// The search field is in the menu (components/tab-bar)
export const Route = createFileRoute('/_plain/urunler/')({
  // Validates Query String (?… part of URL) - URL Is Untrusted Input.
  validateSearch: (search: Record<string, unknown>): ProductFilters => ({
    // TanStack turns ?q=123 into a number: keep it as text
    q: typeof search.q === 'string' || typeof search.q === 'number' ? String(search.q) : undefined,
    market: isShop(search.market) ? search.market : undefined,
    gizle: search.gizle === true ? true : undefined,
  }),
  // Never picked what to avoid (first visit): the picker first
  beforeLoad: ({ search }) => {
    if (usePreferences.getState().groups === null)
      throw redirect({ to: '/kacin', search: { market: search.market } });
  },
  loaderDeps: ({ search }) => search, // loader re-runs when the URL's filters change
  // Started, not waited for: the page opens at once and shows gray shapes until the products are here
  loader: ({ context: { queryClient }, deps }) => {
    queryClient
      .infiniteQuery({
        ...productsQuery(deps, usePreferences.getState().groups ?? []),
        staleTime: 'static',
      })
      .catch(() => {}); // the page shows the error
  },
  component: ProductsPage,
});

// Facts only: what the label lists from YOUR list, never a verdict on the product
function Marker({ avoided }: { avoided: string | null }) {
  if (avoided === null) return <span className={styles.mark}>İçerik bilgisi yok</span>;
  if (avoided) return <span className={`${styles.mark} ${styles.has}`}>{avoided}</span>;
  return <span className={`${styles.mark} ${styles.ok}`}>✓ Kaçındıkların yok</span>;
}

// Gray shapes where products will be (skeleton loading). ref = on the first one
function Skeletons({ count, ref }: { count: number; ref?: Ref<HTMLLIElement> }) {
  return Array.from({ length: count }, (_, i) => (
    <li key={i} ref={i === 0 ? ref : undefined} aria-hidden='true'>
      <div className={styles.row}>
        <span className={`${styles.noImage} skeleton`} />
        <div>
          <span className='skeleton' />
          <span className='skeleton' />
          <span className='skeleton' />
        </div>
      </div>
    </li>
  ));
}

function ProductsPage() {
  const filters = Route.useSearch(); // Get Return Value From validateSearch
  const avoid = usePreferences((state) => state.groups) ?? [];
  const save = usePreferences((state) => state.save);
  const { data, hasNextPage, fetchNextPage, isFetchNextPageError } = useInfiniteQuery({
    ...productsQuery(filters, avoid),
    // while typing or hiding: the old list stays until the new one is here. Another shop: gray shapes
    placeholderData: (old, query) =>
      query?.queryKey[1].market === filters.market ? old : undefined,
    throwOnError: (_, query) => query.state.data === undefined, // first page failed → error screen
  });
  const navigate = Route.useNavigate();
  const items = data?.pages.flatMap((page) => page.items);
  const where = filters.market ? SHOPS[filters.market] : 'Tüm marketler';

  const filter = (changes: ProductFilters) =>
    navigate({ search: (prev) => ({ ...prev, ...changes }), replace: true });

  // The end of the list is near the screen → load the next page
  const watchEnd = (end: HTMLElement | null) => {
    if (!end) return;
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && fetchNextPage(),
      { rootMargin: '1000px' },
    );
    observer.observe(end);
    return () => observer.disconnect();
  };

  return (
    <section className={`page ${styles.list}`}>
      <PageTitle>{filters.q ? `${filters.q} – ${where}` : where}</PageTitle>
      <Header>
        {/* the title is the shop selector: an invisible real <select> on top, so the phone shows its own list */}
        <div className={styles.shop}>
          <h1>{where}</h1>
          <svg width='19' height='12' viewBox='0 0 19 12' className='icon' aria-hidden='true'>
            <path d='M2 2l7.5 7.5L17 2' />
          </svg>
          <select
            aria-label='Market'
            value={filters.market ?? ''}
            onChange={(e) => {
              const market = isShop(e.target.value) ? e.target.value : undefined;
              save({ shop: market ?? '' });
              filter({ market });
            }}
          >
            <option value=''>Tüm marketler</option>
            {Object.entries(SHOPS).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <Link to='/kacin' className={`round ${styles.avoid}`} aria-label='Kaçındıklarım'>
          <svg width='22' height='22' viewBox='0 0 24 24' className='icon' aria-hidden='true'>
            <path d='M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2' />
          </svg>
        </Link>
      </Header>
      {avoid.length > 0 && (
        // default…, not checked: it never snaps back while new results load
        <Switch
          className={styles.hide}
          defaultChecked={filters.gizle ?? false}
          onChange={(e) => filter({ gizle: e.currentTarget.checked || undefined })}
        >
          Kaçındıklarımı gizle
        </Switch>
      )}

      {items?.length === 0 && <p className={styles.end}>Bu aramaya uyan ürün yok</p>}
      <ul className={styles.items}>
        {items?.map((p) => (
          <li key={p.id}>
            <Link to='/urunler/$id' params={{ id: p.id }}>
              {p.imageUrl ? <Photo src={p.imageUrl} /> : <span className={styles.noImage} />}
              <div>
                <span className={styles.name}>{productName(p.name)}</span>
                {!filters.market && <small>{SHOPS[p.shop]}</small>}
                <span className={styles.foot}>
                  <b>{price(p.price)}</b>
                  {avoid.length > 0 && <Marker avoided={p.avoided} />}
                </span>
              </div>
            </Link>
          </li>
        ))}
        {!items && <Skeletons count={8} />}
        {hasNextPage && !isFetchNextPageError && (
          // key: a new page moves the end, so watch it again
          <Skeletons key={data?.pages.length} count={4} ref={watchEnd} />
        )}
      </ul>

      {isFetchNextPageError && (
        <button type='button' className='cta' onClick={() => fetchNextPage()}>
          Tekrar dene
        </button>
      )}
      {!hasNextPage && data?.pages.at(-1)?.hasMore && (
        <p className={styles.end}>Aradığını bulmak için arama yap</p>
      )}
    </section>
  );
}
