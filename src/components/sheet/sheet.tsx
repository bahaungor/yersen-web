import { useRef, type ReactNode } from 'react';
import styles from './sheet.module.css';

// A button and the card it opens: slides up from the bottom on a phone, in the middle on a computer.
// Closes with X, Escape or a tap next to it
export function Sheet({ button, label, className, title, children }: {
  button: string; label?: string; className?: string; title: string; children: ReactNode; // label = for screen readers, when `button` is only a sign
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type='button' className={className} aria-label={label} onClick={() => dialog.current?.showModal()}>
        {button}
      </button>
      <dialog ref={dialog} className={styles.sheet} aria-label={title}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
        <div className={styles.body}>
          <header>
            <h2>{title}</h2>
            <form method='dialog'>
              <button className={styles.close} aria-label='Kapat'>
                <svg width='13' height='13' viewBox='0 0 13 13' className='icon' aria-hidden='true'>
                  <path d='M1.5 1.5l10 10M11.5 1.5l-10 10' />
                </svg>
              </button>
            </form>
          </header>
          {children}
        </div>
      </dialog>
    </>
  );
}
