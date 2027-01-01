import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import Header, { Back } from '@/components/header/header';
import { PageTitle } from '@/components/page-title/page-title';
import { Photo } from '@/components/photo/photo';
import { SendForm } from '@/components/send-form/send-form';
import { Sheet } from '@/components/sheet/sheet';
import { usePreferences } from '@/lib/preferences';
import {
  productQuery,
  reportProduct,
  SHOPS,
  type LabelVersion,
  type ProductDetail,
  type Span,
} from '@/services/products';
import { price, productName } from '../-format';
import styles from '../urunler.module.css';

// URL /urunler/42 : one product: what it holds from your list, the label text, and where it came from
export const Route = createFileRoute('/_plain/urunler/$id/')({
  // Fetch Into Cache On Link Hover & Page Show, Unless Already Cached
  loader: ({ params, context: { queryClient } }) =>
    queryClient.query({
      ...productQuery(params.id, usePreferences.getState().groups ?? []),
      staleTime: 'static',
    }),
  component: ProductPage,
  pendingComponent: ProductSkeleton,
  pendingMs: 100, // already loaded (usual after a tap on the list) = never shown
});

// Nutrition keys from the scraper → [name, unit], in the order Turkish labels print them. kJ is left out: nobody reads
// it. Unknown keys show as the shop wrote them, after these
const NUTRIENTS: Record<string, [string, string]> = {
  energyKcal: ['Enerji', 'kcal'],
  fat: ['Yağ', 'g'],
  saturatedFat: ['Doymuş yağ', 'g'],
  transFat: ['Trans yağ', 'g'],
  carbohydrate: ['Karbonhidrat', 'g'],
  sugars: ['Şekerler', 'g'],
  fiber: ['Lif', 'g'],
  protein: ['Protein', 'g'],
  salt: ['Tuz', 'g'],
  sodium: ['Sodyum', ''],
};
const PART_OF = ['saturatedFat', 'transFat', 'sugars']; // part of the row above: set back a little

// What a label version changed compared to the one before it
const TRACKED = {
  ingredients: 'içindekiler',
  nutrition: 'besin değerleri',
  info: 'etiket bilgisi',
} as const;
const changes = (v: LabelVersion, older?: LabelVersion) =>
  older
    ? (Object.keys(TRACKED) as (keyof typeof TRACKED)[])
        .filter((k) => JSON.stringify(v[k]) !== JSON.stringify(older[k]))
        .map((k) => TRACKED[k])
        .join(', ')
    : 'ilk görüldüğü';

const date = (iso: string) =>
  new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });

// The label text with the avoided items marked (spans come in text order and never overlap)
function Marked({ text, spans }: { text: string; spans: Span[] }) {
  const parts: React.ReactNode[] = [];
  let at = 0;
  for (const s of spans) {
    if (s.start < at) continue;
    parts.push(text.slice(at, s.start), <mark key={s.start}>{text.slice(s.start, s.end)}</mark>);
    at = s.end;
  }
  parts.push(text.slice(at));
  return <>{parts}</>;
}

// What the label lists from YOUR list. Facts and neutral words only
function Avoided({ p }: { p: ProductDetail }) {
  if (p.avoided === null)
    return (
      <section className={styles.box}>
        <h2>İçerik bilgisi yok</h2>
        <p>İçindekiler listesi bulunamadığı için kontrol edemedik.</p>
      </section>
    );
  if (!p.avoided)
    return (
      <section className={`${styles.box} ${styles.ok}`}>
        <h2>✓ Kaçındıkların yok</h2>
      </section>
    );
  return (
    <section className={`${styles.box} ${styles.has}`}>
      <h2>{p.avoided} içeriyor</h2>
      <ul>
        {p.found.map((found) => {
          const [, name, group] = found.match(/^(.+) \(([^()]+)\)$/) ?? [found, found]; // "Lesitinler (Emülgatör …)"
          return (
            <li key={found}>
              {name}
              {group && <small>{group}</small>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// "Hata bildir": a wrong "contains" must be fixed fast, so reaching us is one tap away
function Report({ id }: { id: string }) {
  return (
    <Sheet button='Hata bildir' className={styles.reportButton} title='Hata bildir'>
      <SendForm send={(form) => reportProduct(id, form)}>
        <label>
          Ne yanlış?
          <textarea
            name='message'
            rows={3}
            maxLength={1000}
            required
            placeholder='Etikette bu madde yazmıyor'
          />
        </label>
      </SendForm>
    </Sheet>
  );
}

// Gray shapes until the product is here (skeleton loading)
function ProductSkeleton() {
  return (
    <section className={`page ${styles.product}`} role='status' aria-label='Yükleniyor'>
      <Header>
        <Back />
      </Header>
      <div className={styles.columns}>
        <div className={`${styles.photo} skeleton`} />
        <div>
          <div className={`${styles.titleSkeleton} skeleton`} />
          <div className={`${styles.boxSkeleton} skeleton`} />
          <div className={`${styles.boxSkeleton} skeleton`} />
        </div>
      </div>
    </section>
  );
}

function ProductPage() {
  const { id } = Route.useParams(); // Get $ Values From URL Path
  const avoid = usePreferences((state) => state.groups) ?? [];
  // Read Data From Cache (Filled By Loader). Re-Renders When It Refreshes
  const { data: p } = useSuspenseQuery(productQuery(id, avoid));
  // the database returns keys in its own order (by length): sort them back into label order
  const order = Object.keys(NUTRIENTS);
  const rank = (key: string) => (order.includes(key) ? order.indexOf(key) : order.length);
  const nutrients = Object.entries(p.nutrition ?? {})
    .filter(([key]) => key !== 'energyKj')
    .sort(([a], [b]) => rank(a) - rank(b));

  return (
    <article className={`page ${styles.product}`}>
      <PageTitle>{p.name}</PageTitle>
      <Header>
        <Back />
      </Header>
      <div className={styles.columns}>
        {p.imageUrl ? <Photo key={p.id} src={p.imageUrl} className={styles.photo} /> : <span />}
        <div className={styles.facts}>
          <h1>{productName(p.name)}</h1>
          {avoid.length > 0 && <Avoided p={p} />}
          {p.swap && (
            <Link to='/urunler/$id' params={{ id: p.swap.id }} className={styles.swap}>
              {p.swap.imageUrl && <Photo key={p.swap.id} src={p.swap.imageUrl} />}
              <span>
                <small>Bunda kaçındıkların yok</small>
                <b>{productName(p.swap.name)}</b>
                <small>
                  {SHOPS[p.swap.shop]}, {price(p.swap.price)}
                </small>
              </span>
              <svg width='9' height='15' viewBox='0 0 9 15' className='icon' aria-hidden='true'>
                <path d='M1.5 1.5l6 6-6 6' />
              </svg>
            </Link>
          )}

          <h2>Fiyatlar</h2>
          <dl className={styles.rows}>
            {p.listings.map((l) => (
              <div key={l.shop}>
                <dt>{SHOPS[l.shop]}</dt>
                <dd>{price(l.price)}</dd>
              </div>
            ))}
          </dl>

          <h2>Etikette yazan içindekiler</h2>
          <p className={`${styles.box} ${styles.ingredients}`}>
            {p.ingredients ? (
              <Marked text={p.ingredients} spans={p.spans} />
            ) : (
              'İçindekiler listesi bulunamadı.'
            )}
            <small>Son kontrol: {date(p.lastSeenAt)}</small>
          </p>
          <Report key={id} id={id} />

          {nutrients.length > 0 && (
            <>
              <h2>Besin değerleri, 100 g/ml</h2>
              <dl className={styles.rows}>
                {nutrients.map(([key, { per100 }]) => {
                  const [name, unit] = NUTRIENTS[key] ?? [key, ''];
                  return (
                    <div key={key} className={PART_OF.includes(key) ? styles.sub : undefined}>
                      <dt>{name}</dt>
                      <dd>{per100 === null ? '—' : `${per100.toLocaleString('tr-TR')} ${unit}`}</dd>
                    </div>
                  );
                })}
              </dl>
            </>
          )}

          {Object.keys(p.info).length > 0 && (
            <>
              <h2>Etiket bilgileri</h2>
              <dl className={`${styles.rows} ${styles.text}`}>
                {Object.entries(p.info).map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}

          {/* label changes only (not a more complete reading of the same label); none = nothing changed yet */}
          {p.history.some((v) => v.changed) && (
            <>
              <h2>Etiket geçmişi</h2>
              <dl className={styles.rows}>
                {p.history.map(
                  (v, i) =>
                    (v.changed || i === p.history.length - 1) && (
                      <div key={`${v.firstSeenAt}-${i}`}>
                        <dt>{date(v.firstSeenAt)}</dt>
                        <dd>{changes(v, p.history[i + 1])}</dd>
                      </div>
                    ),
                )}
              </dl>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
