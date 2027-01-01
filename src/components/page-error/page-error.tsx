import { useEffect } from 'react';
import { Link, useRouter, type ErrorComponentProps } from '@tanstack/react-router';
import Header from '@/components/header/header';
import { HttpError, isUserError } from '@/lib/http';
import { sessionId } from '@/lib/session';
import styles from './page-error.module.css';

// what the page can explain to the user.
// Expected failures: NOT reported, the backend already logs them
const explain = (error: unknown) => {
  if (!(error instanceof HttpError)) return null;
  // server wrote the message for users (it has a code)
  if (isUserError(error)) return error.message;
  if (error.status === 0) return 'Sunucuya ulaşılamıyor. İnternet bağlantını kontrol et.';
  return null; // 5xx or 4xx without code (e.g endpoint not deployed): bug
};

// Default error screen of every page/layout (router.tsx: defaultErrorComponent).
// Shows INSIDE the layout, so the menu keeps working
export function PageError({ error }: ErrorComponentProps) {
  const router = useRouter(); // Hook That Gives You Access To Router Instance
  const message = explain(error);
  useEffect(() => {
    // not explainable = a bug → your error tracker
    if (message === null) reportError(error);
  }, [error, message]);

  // what to quote to support: server's request ID or browser's session ID
  const reference = (error instanceof HttpError && error.requestId) || sessionId;

  return (
    <div role='alert' className={`page ${styles.box}`}>
      <Header />
      <p>{message ?? `Bu sayfada bir sorun oluştu. Destek için referans: ${reference}`}</p>
      {/* invalidate() re-runs the page's loader again and redraws it */}
      {/* the server's own "no" (has a code) won't change on retry. */}
      {!isUserError(error) && (
        <button type='button' className='cta' onClick={() => router.invalidate()}>
          Tekrar dene
        </button>
      )}
      {/* always a way out, e.g. "Ürün bulunamadı" (a product removed from the shop) */}
      <Link to='/'>Ana sayfaya dön</Link>
    </div>
  );
}
