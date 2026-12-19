import { useEffect } from 'react';
import type { ErrorComponentProps } from '@tanstack/react-router';
import { sessionId } from '@/lib/session';
import styles from './root-error.module.css';

// Last resort (__root.tsx: errorComponent): only when app itself breaks (root or an error screen).
// Page errors never get here: PageError handles them inside the layout.
// No header/footer on purpose: if one of them is what crashed, the error screen would crash too
export function RootError({ error }: ErrorComponentProps) {
  useEffect(() => reportError(error), [error]); // → your error tracker (dev shows twice: StrictMode)
  
  return (
    <main role='alert' className={styles.page}>
      <title>Something went wrong</title>
      <h1 className={styles.title}>Something went wrong</h1>
      <p className={styles.text}>Reload the page to try again. If it keeps happening, send us this reference:</p>
      <code className={styles.ref}>{sessionId}</code>
      {/* full reload on purpose: last-resort screen, clean restart is safer than retrying in place */}
      <button className={styles.reload} onClick={() => location.reload()}>
        Reload
      </button>
    </main>
  );
}