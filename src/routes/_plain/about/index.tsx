import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { PageTitle } from '@/components/page-title/page-title';
import style from './about.module.css';

// Tabs, written once. `as const` keeps exact strings ( 'overview' | 'faq' | 'changelog' )
const TABS = ['overview', 'faq', 'changelog'] as const;
type Tab = (typeof TABS)[number];
const isTab = (value: unknown): value is Tab => TABS.includes(value as Tab);

// file routes/_plain/about.tsx → URL /about
export const Route = createFileRoute('/_plain/about/')({
  // Validates Query String (?… part of the URL) - URL Is Untrusted Input.
  validateSearch: (search: Record<string, unknown>): { tab?: Tab } => ({
    // Anything that isn't known tab → undefined
    // { tab?: Tab } → Optional, so <Link to='/about'> needs no search
    tab: isTab(search.tab) ? search.tab : undefined,
  }),
  component: AboutPage,
});

function AboutPage() {
  // typed: Tab, never a random string
  const { tab = 'overview' } = Route.useSearch(); // Get validateSearch Return Value

  // `from` = search updates are type-checked for THIS page
  const navigate = useNavigate({ from: Route.fullPath });

  return (
    <>
      <PageTitle>About</PageTitle>
      <meta name='description' content='What this app does and who it is for' />
      <h1>About</h1>

      {/* Tabs are real links: shareable, open in a new tab, Back works. 
      replace = no history entry per click */}
      <nav className={style.nav} aria-label='About sections'>
        {TABS.map((t) => (
          <Link key={t} from={Route.fullPath} search={{ tab: t }} replace
            aria-current={t === tab ? 'page' : undefined}>
            {t}
          </Link>
        ))}
      </nav>

      {tab === 'overview' && <p>What this app does.</p>}
      {tab === 'faq' && <p>Questions and answers.</p>}
      {tab === 'changelog' && <p>Current version: {import.meta.env.VITE_APP_VERSION}</p>}
      {/* Moving from code (a key press, after a save, a timer): useNavigate. */}
      <button className={style.btn} type='button'
        onClick={() => navigate({ search: (prev) => ({ ...prev, tab: 'faq' }), replace: true })}
      >
        Jump to FAQ
      </button>

      {/* ANOTHER site: a plain <a>. <Link> is only for this app's pages */}
      <p><a href='https://tanstack.com/router' target='_blank'>TanStack Router docs</a></p>
    </>
  );
}