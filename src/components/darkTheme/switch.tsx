import { useState } from 'react';
import styles from './switch.module.css';

// Light/dark switch: same look and behavior as greenide.com's ThemeToggle.
// Choice is saved in a cookie shared by every *.greenide.com site, so switching here
// also switches portfolio and other apps. index.html applies it before first paint.
export default function ThemeSwitch() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));

  const handleClick = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    // Domain=greenide.com: one setting for portfolio and every app. Not on localhost
    const domain = location.hostname.endsWith('greenide.com')
      ? '; Domain=greenide.com; Secure'
      : '';
    document.cookie = `theme=${next ? 'dark' : 'light'}; Path=/; Max-Age=31536000; SameSite=Lax${domain}`;
  };

  return (
    <button
      type='button'
      className={styles.toggle}
      onClick={handleClick}
      aria-label='Dark theme'
      aria-pressed={dark}
    >
      {dark ? (
        <svg width='20' height='20' viewBox='0 0 24 24' aria-hidden='true'>
          <circle cx='12' cy='12' r='4' />
          <path d='M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4' />
        </svg>
      ) : (
        <svg width='20' height='20' viewBox='0 0 24 24' aria-hidden='true'>
          <path d='M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z' />
        </svg>
      )}
    </button>
  );
}