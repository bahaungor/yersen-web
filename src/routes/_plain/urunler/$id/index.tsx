import { useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useMutation, useSuspenseQueries } from '@tanstack/react-query';
import { PageTitle } from '@/components/page-title/page-title';
import { userMessage } from '@/lib/http';
import { usePreferences } from '@/lib/preferences';
import { additivesQuery } from '@/services/additives';
import { productQuery, reportProduct, SHOPS, type ProductDetail, type ProductVersion, type Span } from '@/services/products';
import { price } from '../-price';
import styles from '../urunler.module.css';

// URL /urunler/42 : step 4, one product: what it holds from your list, the label text, and where it came from
export const Route = createFileRoute('/_plain/urunler/$id/')({
  // Fetch Into Cache On Link Hover & Page Show, Unless Already Cached
  loader: ({ params, context: { queryClient } }) =>
    Promise.all([
      queryClient.query({ ...productQuery(params.id, usePreferences.getState().avoid ?? []), staleTime: 'static' }),
      queryClient.query({ ...additivesQuery(), staleTime: 'static' }),
    ]),
  component: ProductPage,
});

// Nutrition keys from the scraper → row names. Unknown keys show as the shop wrote them
const NUTRIENTS: Record<string, string> = {
  energyKcal: 'Enerji (kcal)', energyKj: 'Enerji (kJ)', fat: 'Yağ (g)', saturatedFat: 'Doymuş yağ (g)',
  transFat: 'Trans yağ (g)', carbohydrate: 'Karbonhidrat (g)', sugars: 'Şekerler (g)', fiber: 'Lif (g)',
  protein: 'Protein (g)', salt: 'Tuz (g)', sodium: 'Sodyum',
};

// What a version changed compared to the one before it
const TRACKED = { price: 'fiyat', name: 'ad', brand: 'marka', ingredients: 'içindekiler',
  nutrition: 'besin değerleri', info: 'etiket bilgisi', imageUrl: 'fotoğraf' } as const;
const changes = (v: ProductVersion, older?: ProductVersion) =>
  older
    ? (Object.keys(TRACKED) as (keyof typeof TRACKED)[]).filter((k) => JSON.stringify(v[k]) !== JSON.stringify(older[k])).map((k) => TRACKED[k]).join(', ')
    : 'ilk görüldüğü';

const date = (iso: string) => new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });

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
function Avoided({ p, names }: { p: ProductDetail; names: Record<string, string> }) {
  if (p.avoided === null)
    return (
      <section className={styles.box}>
        <h2>İçerik bilgisi yok</h2>
        <p>Market sayfasında içindekiler listesi olmadığı için kontrol edemedik.</p>
      </section>
    );
  if (!p.avoided.length)
    return <section className={`${styles.box} ${styles.okBox}`}><h2>✓ Kaçındığınız madde yok</h2></section>;
  return (
    <section className={`${styles.box} ${styles.hasBox}`}>
      <h2>Kaçındığınız {p.avoided.length} madde var</h2>
      <ul className={styles.adds}>
        {p.avoided.map((code) => (
          <li key={code}><b>{code.startsWith('E') ? code : '—'}</b>{names[code] ?? code}</li>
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
    return <button type='button' className={styles.link} onClick={() => setOpen(true)}>Hata bildir</button>;
  return (
    <form className={styles.report}
      onSubmit={(e) => {
        e.preventDefault(); // Stop browser's own page reload
        send.mutate({ id, message: String(new FormData(e.currentTarget).get('message')) });
      }}>
      <label>
        Ne yanlış?
        <textarea name='message' rows={3} maxLength={1000} required placeholder='Örneğin: etikette E631 yazmıyor' />
      </label>
      {send.error && <p role='alert' className={styles.error}>{userMessage(send.error, 'Gönderilemedi. Tekrar deneyin.')}</p>}
      <button disabled={send.isPending}>{send.isPending ? 'Gönderiliyor…' : 'Gönder'}</button>
    </form>
  );
}

function ProductPage() {
  const { id } = Route.useParams(); // Get $ Values From URL Path
  const avoid = usePreferences((state) => state.avoid) ?? [];
  // Read Data From Cache (Filled By Loader). Re-Renders When It Refreshes
  const [{ data: p }, { data: additives }] = useSuspenseQueries({ queries: [productQuery(id, avoid), additivesQuery()] });
  const nutrients = Object.entries(p.nutrition ?? {});
  const hasRa = nutrients.some(([, n]) => n.ra !== undefined);

  return (
    <article className={styles.page}>
      <PageTitle>{p.name}</PageTitle>
      <div className={styles.head}>
        {p.imageUrl && <img src={p.imageUrl} alt={p.name} className={styles.photo} />}
        <div>
          <h1>{p.name}</h1>
          {p.brand && <p className={styles.muted}>{p.brand}</p>}
          <p className={styles.big}>{price(p.price)}</p>
          <p className={styles.muted}>{SHOPS[p.shop]}</p>
        </div>
      </div>

      {avoid.length > 0 && <Avoided p={p} names={additives.names} />}

      <section className={styles.box}>
        <h2>Etikette yazan içindekiler</h2>
        <p className={styles.ing}>
          {p.ingredients ? <Marked text={p.ingredients} spans={p.spans.filter((s) => avoid.includes(s.code))} /> : 'Market sayfasında içindekiler yazmıyor.'}
        </p>
        <p className={styles.src}>Kaynak: {SHOPS[p.shop]} ürün sayfası, {date(p.lastSeenAt)}</p>
        <div className={styles.actions}>
          <a href={p.url} target='_blank' rel='noreferrer'>Market sayfasında aç</a>
          <Report id={p.id} />
        </div>
      </section>

      {nutrients.length > 0 && (
        <section className={styles.box}>
          <h2>Besin değerleri</h2>
          <table className={styles.table}>
            <thead>
              <tr><th>100 g/ml için</th><th>Miktar</th>{hasRa && <th>Günlük %</th>}</tr>
            </thead>
            <tbody>
              {nutrients.map(([key, n]) => (
                <tr key={key}><td>{NUTRIENTS[key] ?? key}</td><td>{n.per100 ?? '—'}</td>{hasRa && <td>{n.ra ?? ''}</td>}</tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {Object.keys(p.info).length > 0 && (
        <dl className={`${styles.box} ${styles.info}`}>
          {Object.entries(p.info).map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
          ))}
        </dl>
      )}

      {/* one version = nothing has changed yet */}
      {p.history.length > 1 && (
        <section className={styles.box}>
          <h2>Geçmiş</h2>
          <table className={styles.table}>
            <thead>
              <tr><th>Görüldüğü tarih</th><th>Fiyat</th><th>Değişen</th></tr>
            </thead>
            <tbody>
              {p.history.map((v, i) => (
                <tr key={`${v.firstSeenAt}-${i}`}><td>{date(v.firstSeenAt)}</td><td>{price(v.price)}</td><td>{changes(v, p.history[i + 1])}</td></tr>
              ))}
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
            <b>{p.swap.name}</b>
            <small>{price(p.swap.price)}</small>
          </span>
          <span className={styles.go}>Gör</span>
        </Link>
      )}
    </article>
  );
}
