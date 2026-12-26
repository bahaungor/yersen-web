import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import ThemeSwitch from '../darkTheme/switch';
import BrandMark from '../brand-mark/brand-mark';
import styles from './header.module.css';

const PRODUCT = 'YERSEN'; // this app's name, shown next to its logo

// Family header: logo + product name, one link to this app's home.
// Greenide itself is linked from the footer.
// menu: optional button at the start (the sidebar layout passes <Menubtn />)
export default function Header({ menu }: { menu?: ReactNode }) {
  return (
    <header className={styles.bar}>
      {menu}
      <Link to='/' className={styles.brand}>
        <BrandMark size={48} />
        <span>{PRODUCT}</span>
      </Link>
      <div className={styles.end}>
        <ThemeSwitch />
      </div>
    </header>
  );
}