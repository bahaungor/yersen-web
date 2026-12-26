import { useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useMutation, useSuspenseQuery } from '@tanstack/react-query';
import { PageTitle } from '@/components/page-title/page-title';
import { userMessage } from '@/lib/http';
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

// URL /urunler/42 : step 4, one product: what it holds from your list, the label text, and where it came from
export const Route = createFileRoute('/_plain/urunler/$id/')({
  // Fetch Into Cache On Link Hover & Page Show, Unless Already Cached
  loader: ({ params, context: { queryClient } }) =>
    queryClient.query({
      ...productQuery(params.id, usePreferences.getState().groups ?? []),
      staleTime: 'static',
    }),
  component: ProductPage,
});

// Nutrition keys from the scraper → row names, in the order Turkish labels print them.
// Unknown keys show as the shop wrote them, after these
const NUTRIENTS: Record<string, string> = {
  energyKcal: 'Enerji (kcal)',
  energyKj: 'Enerji (kJ)',
  fat: 'Yağ (g)',
  saturatedFat: 'Doymuş yağ (g)',
  transFat: 'Trans yağ (g)',
  carbohydrate: 'Karbonhidrat (g)',
  sugars: 'Şekerler (g)',
  fiber: 'Lif (g)',
  protein: 'Protein (g)',
  salt: 'Tuz (g)',
  sodium: 'Sodyum',
};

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
      <section className={`${styles.box} ${styles.okBox}`}>
        <h2>✓ Kaçındığınız madde yok</h2>
      </section>
    );
  return (
    <section className={`${styles.box} ${styles.hasBox}`}>
      <h2>{p.avoided} içeriyor</h2>
      <ul className={styles.adds}>
        {p.found.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
    </section>
  );
}

// "Hata bildir": a wrong "contains" must be fixed fast, so reaching us is one tap away
function Report({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const send = useMutation({ mutationFn: reportProduct });
  if (send.isSuccess) return <p role='status'>Teşekkürler, bildiriminiz bize ulaştı.</p>;
  if (!open)
    return (
      <button type='button' className={styles.link} onClick={() => setOpen(true)}>
        Hata bildir
      </button>
    );
  return (
    <form
      className={styles.report}
      onSubmit={(e) => {
        e.preventDefault(); // Stop browser's own page reload
        send.mutate({ id, message: String(new FormData(e.currentTarget).get('message')) });
      }}
    >
      <label>
        Ne yanlış?
        <textarea
          name='message'
          rows={3}
          maxLength={1000}
          required
          placeholder='Örneğin: etikette E631 yazmıyor'
        />
      </label>
      {send.error && (
        <p role='alert' className={styles.error}>
          {userMessage(send.error, 'Gönderilemedi. Tekrar deneyin.')}
        </p>
      )}
      <button disabled={send.isPending}>{send.isPending ? 'Gönderiliyor…' : 'Gönder'}</button>
    </form>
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
  const nutrients = Object.entries(p.nutrition ?? {}).sort(([a], [b]) => rank(a) - rank(b));
  const hasRa = nutrients.some(([, n]) => n.ra !== undefined);

  return (
    <article className={styles.page}>
      <PageTitle>{p.name}</PageTitle>
      <div className={styles.head}>
        {p.imageUrl && <img src={p.imageUrl} alt={p.name} className={styles.photo} />}
        <div>
          <h1>{productName(p.name)}</h1>
          {p.brand && <p className={styles.muted}>{p.brand}</p>}
          <ul className={styles.shops}>
            {p.listings.map((l) => (
              <li key={l.shop}>
                {SHOPS[l.shop]}
                <b>{price(l.price)}</b>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {avoid.length > 0 && <Avoided p={p} />}

      <section className={styles.box}>
        <h2>Etikette yazan içindekiler</h2>
        <p className={styles.ing}>
          {p.ingredients ? (
            <Marked text={p.ingredients} spans={p.spans} />
          ) : (
            'İçindekiler listesi bulunamadı.'
          )}
        </p>
        <p className={styles.src}>Son kontrol: {date(p.lastSeenAt)}</p>
        <div className={styles.actions}>
          <Report id={p.id} />
        </div>
      </section>

      {nutrients.length > 0 && (
        <section className={styles.box}>
          <h2>Besin değerleri</h2>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>100 g/ml için</th>
                <th>Miktar</th>
                {hasRa && <th>Günlük&nbsp;%</th>}
              </tr>
            </thead>
            <tbody>
              {nutrients.map(([key, n]) => (
                <tr key={key}>
                  <td>
                    {
                      (NUTRIENTS[key] ?? key).replace(
                        ' (',
                        '\u00a0(',
                      ) /* unit never alone on a line */
                    }
                  </td>
                  <td>{n.per100?.toLocaleString('tr-TR') ?? '—'}</td>
                  {hasRa && <td>{n.ra?.toLocaleString('tr-TR')}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {Object.keys(p.info).length > 0 && (
        <dl className={`${styles.box} ${styles.info}`}>
          {Object.entries(p.info).map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}

      {/* label changes only (not a more complete reading of the same label); none = nothing changed yet */}
      {p.history.some((v) => v.changed) && (
        <section className={styles.box}>
          <h2>Etiket geçmişi</h2>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Tarih</th>
                <th>Değişen</th>
              </tr>
            </thead>
            <tbody>
              {p.history.map(
                (v, i) =>
                  (v.changed || i === p.history.length - 1) && (
                    <tr key={`${v.firstSeenAt}-${i}`}>
                      <td>{date(v.firstSeenAt)}</td>
                      <td>{changes(v, p.history[i + 1])}</td>
                    </tr>
                  ),
              )}
            </tbody>
          </table>
        </section>
      )}

      {/* stays at the bottom of the screen while scrolling */}
      {p.swap && (
        <Link to='/urunler/$id' params={{ id: p.swap.id }} className={styles.swap}>
          {p.swap.imageUrl && <img src={p.swap.imageUrl} alt='' />}
          <span>
            <small>Aynı markette, kaçındıklarınız olmadan</small>
            <b>{productName(p.swap.name)}</b>
            <small>{price(p.swap.price)}</small>
          </span>
          <span className={styles.go}>Gör</span>
        </Link>
      )}
    </article>
  );
}
