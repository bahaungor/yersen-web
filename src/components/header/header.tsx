import type { ReactNode } from 'react';
import { Link, useCanGoBack, useRouter } from '@tanstack/react-router';
import ThemeSwitch from '../darkTheme/switch';
import BrandMark from '../brand-mark/brand-mark';
import styles from './header.module.css';

// Top row of every page: the page's title or a back button (nothing given = the logo) + the dark/light button
export default function Header({ children = <Brand /> }: { children?: ReactNode }) {
  return (
    <header className={styles.bar}>
      {children}
      <ThemeSwitch />
    </header>
  );
}

function Brand({ small }: { small?: boolean }) {
  return (
    <Link to='/' className={`${styles.brand} ${small ? styles.small : ''}`}>
      <BrandMark size={small ? 32 : 52} />
      YERSEN
    </Link>
  );
}

// Back button + small logo (a shared link opens here: people see whose page it is). Back to where you were. Opened from a shared link (nothing to go back to) = first page
export function Back() {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  return (
    <>
      <button
        type='button'
        className='round'
        aria-label='Geri'
        onClick={() => (canGoBack ? router.history.back() : router.navigate({ to: '/' }))}
      >
        <svg width='11' height='19' viewBox='0 0 11 19' className='icon' aria-hidden='true'>
          <path d='M9 2 2 9.5 9 17' />
        </svg>
      </button>
      <Brand small />
    </>
  );
}
