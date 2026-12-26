import { useState } from 'react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { PageTitle } from '@/components/page-title/page-title';
import { Switch } from '@/components/switch/switch';
import { usePreferences } from '@/lib/preferences';
import { additivesQuery } from '@/services/additives';
import { isShop, type Shop } from '@/services/products';
import styles from './kacin.module.css';

// URL /kacin?market=migros : step 2, what do you want to avoid? Saved only on "Ürünleri göster"
export const Route = createFileRoute('/_plain/kacin/')({
  // Validates Query String (?… part of URL) - URL Is Untrusted Input.
  validateSearch: (search: Record<string, unknown>): { market?: Shop } => ({
    market: isShop(search.market) ? search.market : undefined, // where to continue to
  }),
  loader: ({ context }) => context.queryClient.query({ ...additivesQuery(), staleTime: 'static' }),
  component: AvoidPage,
});

function AvoidPage() {
  const { market } = Route.useSearch();
  const { data } = useSuspenseQuery(additivesQuery());
  const saved = usePreferences((state) => state.avoid);
  const save = usePreferences((state) => state.save);
  const navigate = useNavigate();
  const [picked, setPicked] = useState(() => new Set(saved ?? []));
  const [filter, setFilter] = useState('');

  const toggle = (codes: string[], on: boolean) =>
    setPicked((prev) => {
      const next = new Set(prev);
      for (const code of codes) if (on) next.add(code); else next.delete(code);
      return next;
    });

  // single codes, filtered by code or name ("e330", "sitrik")
  const needle = filter.trim().toLocaleLowerCase('tr');
  const singles = Object.entries(data.names).filter(
    ([code, name]) => code !== 'palm-oil' && `${code} ${name}`.toLocaleLowerCase('tr').includes(needle),
  );

  return (
    <section className={styles.page}>
      <PageTitle>Kaçındıklarınız</PageTitle>
      <h1>Nelerden kaçınmak istiyorsunuz?</h1>
      <p className={styles.lead}>Etiketinde bunlar yazan ürünleri işaretleyeceğiz. İstediğiniz zaman değiştirebilirsiniz.</p>

      <div className={styles.groups}>
        {data.groups.map((group) => (
          <Switch key={group.id} className={styles.group}
            checked={group.codes.every((code) => picked.has(code))}
            onChange={(e) => toggle(group.codes, e.currentTarget.checked)}>
            <b>{group.label}</b>
            <small>{group.hint}</small>
          </Switch>
        ))}
      </div>

      <details className={styles.single}>
        <summary>Tek tek E-kodu seçin ({picked.size} seçili)</summary>
        <input type='search' placeholder='Kod veya ad, örn. E330 ya da sitrik' aria-label='Katkı maddesi ara'
          value={filter} onChange={(e) => setFilter(e.target.value)} />
        <ul>
          {singles.map(([code, name]) => (
            <li key={code}>
              <label>
                <input type='checkbox' checked={picked.has(code)} onChange={(e) => toggle([code], e.currentTarget.checked)} />
                <b>{code}</b> {name}
              </label>
            </li>
          ))}
        </ul>
      </details>

      <button type='button' className={styles.cta}
        onClick={() => {
          save({ avoid: [...picked] }); // nothing picked = saved as "nothing", so this page isn't shown again
          navigate({ to: '/urunler', search: { market } });
        }}>
        Ürünleri göster
      </button>
      <p className={styles.note}>
        Türkiye'de satılan tüm katkı maddeleri kullanım için onaylıdır. Bu bir güvenlik puanı değil, sizin tercihiniz.
      </p>
    </section>
  );
}
