import { Link } from '@tanstack/react-router';
import { PageTitle } from '../page-title/page-title';
import styles from './not-found.module.css';

// Shown for an unknown URL (__root.tsx: notFoundComponent)
export function NotFound() {
  return (
    <div className={styles.page}>
      <PageTitle>Sayfa bulunamadı</PageTitle>
      {/* Server answers 200 for every page URL, so tell search engines not to index this one */}
      <meta name='robots' content='noindex' />
      <p className={styles.code} aria-hidden='true'>
        404
      </p>
      <h1 className={styles.title}>Sayfa bulunamadı</h1>
      <p className={styles.text}>Aradığın sayfa yok ya da taşınmış.</p>
      <Link to='/' className={styles.home}>
        Ana sayfaya dön
      </Link>
    </div>
  );
}
