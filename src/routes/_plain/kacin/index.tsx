import { Fragment, useState } from 'react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import Header, { Back } from '@/components/header/header';
import { PageTitle } from '@/components/page-title/page-title';
import { Sheet } from '@/components/sheet/sheet';
import { Switch } from '@/components/switch/switch';
import { usePreferences } from '@/lib/preferences';
import { additivesQuery, type AdditiveGroup } from '@/services/additives';
import { isShop, type Shop } from '@/services/products';
import styles from './kacin.module.css';

// URL /kacin : what do you want to avoid? First visit: everything on, saved with the button (?market = where to
// continue to). Later, from the menu: every switch saves by itself
export const Route = createFileRoute('/_plain/kacin/')({
  // Validates Query String (?… part of URL) - URL Is Untrusted Input.
  validateSearch: (search: Record<string, unknown>): { market?: Shop } => ({
    market: isShop(search.market) ? search.market : undefined,
  }),
  loader: ({ context }) => context.queryClient.query({ ...additivesQuery(), staleTime: 'static' }),
  component: AvoidPage,
});

// The "?" card: official decisions, then studies, all with numbered links: (1, 2)
function Facts({ facts, studies }: Pick<AdditiveGroup, 'facts' | 'studies'>) {
  const all = [...facts.flatMap((f) => f.links), ...studies];
  const numbers = (links: string[]) => (
    <span className={styles.links}>
      (
      {links.map((url, i) => (
        <Fragment key={url}>
          {i > 0 && ', '}
          <a
            href={url}
            target='_blank'
            rel='noopener'
            aria-label={`Kaynak ${all.indexOf(url) + 1}`}
          >
            {all.indexOf(url) + 1}
          </a>
        </Fragment>
      ))}
      )
    </span>
  );
  return (
    <>
      {facts.map(({ text, links }) => (
        <p key={text} className={styles.fact}>
          {text} {numbers(links)}
        </p>
      ))}
      <p>İlgili araştırmalar {numbers(studies)}</p>
      <small className={styles.note}>Araştırmalar bağlantı gösterir, kesin sebep kanıtlamaz</small>
    </>
  );
}

function AvoidPage() {
  const { market } = Route.useSearch();
  const { data } = useSuspenseQuery(additivesQuery());
  const saved = usePreferences((state) => state.groups);
  const save = usePreferences((state) => state.save);
  const navigate = useNavigate();
  const [first, setFirst] = useState(() => data.map((g) => g.id)); // first visit only: not saved yet
  const picked = saved ?? first;

  const toggle = (id: string, on: boolean) => {
    const groups = on ? [...picked, id] : picked.filter((g) => g !== id);
    if (saved) save({ groups });
    else setFirst(groups);
  };

  return (
    <section className={`page ${styles.avoid}`}>
      <PageTitle>Kaçındıklarım</PageTitle>
      {saved ? (
        <Header>
          <h1 className={styles.title}>Kaçındıklarım</h1>
        </Header>
      ) : (
        <>
          <Header>
            <Back />
          </Header>
          <h1 className={styles.title}>Nelerden kaçınmak istiyorsun?</h1>
        </>
      )}
      <p className='lead'>
        Etiketinde bunlar yazan ürünleri senin için {saved ? 'işaretliyoruz' : 'işaretleyeceğiz'}
      </p>

      <ul className={styles.groups}>
        {data.map((group) => (
          <li key={group.id}>
            <Switch
              checked={picked.includes(group.id)}
              onChange={(e) => toggle(group.id, e.currentTarget.checked)}
            >
              <b>{group.label}</b>
              <small>
                {group.hint} {group.more > 0 && <span>+{group.more}</span>}
              </small>
            </Switch>
            <Sheet
              button='?'
              label={`${group.label} nedir?`}
              className={styles.info}
              title={group.label}
            >
              <p>{group.about}</p>
              <Facts facts={group.facts} studies={group.studies} />
            </Sheet>
          </li>
        ))}
      </ul>

      {!saved && (
        <button
          type='button'
          className='cta'
          onClick={() => {
            save({ groups: picked }); // nothing picked = saved as "nothing", so this step isn't shown again
            navigate({ to: '/urunler', search: { market } });
          }}
        >
          Ürünleri göster
        </button>
      )}
    </section>
  );
}
