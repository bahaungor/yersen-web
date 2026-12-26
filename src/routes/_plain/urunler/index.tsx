import { createFileRoute, Link, redirect } from '@tanstack/react-router';
import { useSuspenseQueries } from '@tanstack/react-query';
import { PageTitle } from '@/components/page-title/page-title';
import { Switch } from '@/components/switch/switch';
import { usePreferences } from '@/lib/preferences';
import { additivesQuery, type AdditiveGroup } from '@/services/additives';
import { isShop, productsQuery, SHOPS, type ProductFilters, type Shop } from '@/services/products';
import { price } from './-price';
import styles from './urunler.module.css';

// URL /urunler?q=cips&market=migros&sayfa=2&gizle=true : step 3, products marked by your list (public, no login)
export const Route = createFileRoute('/_plain/urunler/')({
  // Validates Query String (?… part of URL) - URL Is Untrusted Input.
  validateSearch: (search: Record<string, unknown>): ProductFilters => ({
    // TanStack turns ?q=123 into a number: keep it as text
    q: typeof search.q === 'string' || typeof search.q === 'number' ? String(search.q) : undefined,
    market: isShop(search.market) ? search.market : undefined,
    sayfa: Number.isInteger(search.sayfa) && (search.sayfa as number) > 1 ? (search.sayfa as number) : undefined,
    gizle: search.gizle === true ? true : undefined,
  }),
  // Never picked what to avoid (first visit): the picker first
  beforeLoad: ({ search }) => {
    if (usePreferences.getState().avoid === null) throw redirect({ to: '/kacin', search: { market: search.market } });
  },
  loaderDeps: ({ search }) => search, // loader re-runs when the URL's filters change
  loader: ({ context: { queryClient }, deps }) =>
    Promise.all([
      queryClient.query({ ...productsQuery(deps, usePreferences.getState().avoid ?? []), staleTime: 'static' }),
      queryClient.query({ ...additivesQuery(), staleTime: 'static' }),
    ]),
  component: ProductsPage,
});

// "Lezzet arttırıcılar, Palm yağı, E330": whole groups by name, the rest by code
const summary = (avoid: string[], groups: AdditiveGroup[]) => {
  const rest = new Set(avoid);
  const full = groups.filter((g) => g.codes.every((c) => rest.has(c)));
  for (const g of full) for (const c of g.codes) rest.delete(c);
  return [...full.map((g) => g.label), ...rest];
};

// Facts only, neutral colors: what the label lists from YOUR list, never a verdict on the product
function Marker({ avoided }: { avoided: string[] | null }) {
  if (avoided === null) return <span className={`${styles.mark} ${styles.unknown}`}>İçerik bilgisi yok</span>;
  if (avoided.length) return <span className={`${styles.mark} ${styles.has}`}>Kaçındığınız {avoided.length} madde var</span>;
  return <span className={`${styles.mark} ${styles.ok}`}>✓ Kaçındığınız madde yok</span>;
}

function ProductsPage() {
  const filters = Route.useSearch(); // Get Return Value From validateSearch
  const avoid = usePreferences((state) => state.avoid) ?? [];
  const save = usePreferences((state) => state.save);
  // Read Data From Cache (Filled By Loader). Re-Renders When It Refreshes
  const [{ data }, { data: additives }] = useSuspenseQueries({ queries: [productsQuery(filters, avoid), additivesQuery()] });
  const navigate = Route.useNavigate();
  const page = filters.sayfa ?? 1;
  const where = filters.market ? SHOPS[filters.market] : 'Tüm marketler';

  // new search, shop or hide → back to page 1. replace = no history entry per letter; '' removes it from URL
  const filter = (changes: ProductFilters) =>
    navigate({ search: (prev) => ({ ...prev, ...changes, sayfa: undefined }), replace: true });

  return (
    <section className={styles.page}>
      <PageTitle>{filters.q ? `${filters.q} – ${where}` : where}</PageTitle>
      <h1 className={styles.hidden}>{where}</h1>
      <div className={styles.bar}>
        {/* default…, not value/checked: the controls never snap back while new results load */}
        <select aria-label='Market' className={styles.shop} defaultValue={filters.market ?? ''}
          onChange={(e) => {
            const market = isShop(e.target.value) ? e.target.value : undefined;
            save({ shop: market ?? '' });
            filter({ market });
          }}>
          <option value=''>Tüm marketler</option>
          {(Object.entries(SHOPS) as [Shop, string][]).map(([id, name]) => (
            <option key={id} value={id}>{name}</option>
          ))}
        </select>
        <input type='search' className={styles.search} placeholder='Ürün veya marka ara' aria-label='Ara'
          defaultValue={filters.q} onChange={(e) => filter({ q: e.target.value || undefined })} />
      </div>

      <div className={styles.mine}>
        {summary(avoid, additives.groups).map((label) => (
          <span key={label}>{label}</span>
        ))}
        <Link to='/kacin' search={{ market: filters.market }}>{avoid.length ? 'Düzenle' : 'Kaçındıklarınızı seçin'}</Link>
      </div>
      {avoid.length > 0 && (
        <Switch className={styles.hide} defaultChecked={filters.gizle ?? false}
          onChange={(e) => filter({ gizle: e.currentTarget.checked || undefined })}>
          Bunları içerenleri gizle
        </Switch>
      )}

      {data.items.length === 0 && <p className={styles.empty}>Bu aramaya uyan ürün yok.</p>}
      <ul className={styles.grid}>
        {data.items.map((p) => (
          <li key={p.id}>
            <Link to='/urunler/$id' params={{ id: p.id }} className={styles.card}>
              {/* alt='' : the name is written right below, a screen reader would read it twice */}
              {p.imageUrl ? <img src={p.imageUrl} alt='' loading='lazy' /> : <span className={styles.noImage} />}
              <span className={styles.name}>{p.name}</span>
              <span className={styles.price}>{price(p.price)}</span>
              {!filters.market && <span className={styles.muted}>{SHOPS[p.shop]}</span>}
              {avoid.length > 0 && <Marker avoided={p.avoided} />}
            </Link>
          </li>
        ))}
      </ul>

      <nav className={styles.pager} aria-label='Sayfalar'>
        {page > 1 && (
          <Link from={Route.fullPath} search={(prev) => ({ ...prev, sayfa: page > 2 ? page - 1 : undefined })}>
            Önceki sayfa
          </Link>
        )}
        {data.hasMore && (
          <Link from={Route.fullPath} search={(prev) => ({ ...prev, sayfa: page + 1 })}>
            Sonraki sayfa
          </Link>
        )}
      </nav>
    </section>
  );
}
