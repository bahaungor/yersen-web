import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import ThemeSwitch from '../darkTheme/switch';
import BrandMark from '../brand-mark/brand-mark';
import styles from './header.module.css';

const PRODUCT = 'YERSEN'; // this app's name, shown after the Greenide wordmark

// Family header: same bar as greenide.com, plus this app's name (Greenide | Aspire).
// The wordmark leads to greenide.com; the product name leads to this app's home.
// menu: optional button at the start (the sidebar layout passes <Menubtn />)
export default function Header({ menu }: { menu?: ReactNode }) {
  return (
    <header className={styles.bar}>
      {menu}
      <a href='https://greenide.com' className={styles.brand} aria-label='Greenide home'>
        <BrandMark size={48} />
        <span>Greenide</span>
      </a>
      <span className={styles.divider} aria-hidden='true' />
      <Link to='/' className={styles.product}>
        {PRODUCT}
      </Link>
      <div className={styles.end}>
        <ThemeSwitch />
      </div>
    </header>
  );
}