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
  const saved = usePreferences((state) => state.groups);
  const save = usePreferences((state) => state.save);
  const navigate = useNavigate();
  const [picked, setPicked] = useState(() => new Set(saved ?? data.map((g) => g.id))); // first visit: everything on

  const toggle = (id: string, on: boolean) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  return (
    <section className={styles.page}>
      <PageTitle>Kaçındıklarınız</PageTitle>
      <h1>Nelerden kaçınmak istiyorsunuz?</h1>
      <p className={styles.lead}>
        Etiketinde bunlar yazan ürünleri işaretleyeceğiz. İstediğiniz zaman değiştirebilirsiniz.
      </p>

      <div className={styles.groups}>
        {data.map((group) => (
          <Switch
            key={group.id}
            className={styles.group}
            checked={picked.has(group.id)}
            onChange={(e) => toggle(group.id, e.currentTarget.checked)}
          >
            <b>{group.label}</b>
            <small>{group.hint}</small>
          </Switch>
        ))}
      </div>

      <button
        type='button'
        className={styles.cta}
        onClick={() => {
          save({ groups: [...picked] }); // nothing picked = saved as "nothing", so this page isn't shown again
          navigate({ to: '/urunler', search: { market } });
        }}
      >
        Ürünleri göster
      </button>
    </section>
  );
}
