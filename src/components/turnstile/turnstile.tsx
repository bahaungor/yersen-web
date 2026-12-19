// Turnstile: Cloudflare's bot check. Place inside a <form>: the widget adds a hidden
// "cf-turnstile-response" field, so the token is sent along with the other fields.
// The server must check the token (src/utils/turnstile.js) or this protects nothing.
import { useEffect, useRef, useState } from 'react';
import styles from './turnstile.module.css';

type TurnstileApi = {
  render: (el: HTMLElement, options: { sitekey: string; theme: string }) => string;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

// Public key: CI sets the real one; locally Cloudflare's test key, which always passes
const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY ?? '1x00000000000000000000AA';

// Load Cloudflare's script once, only on pages that show the widget
let script: Promise<TurnstileApi> | undefined;

const load = () =>
  (script ??= new Promise((resolve, reject) => {
    const tag = document.createElement('script');
    tag.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    tag.onload = () => resolve(window.turnstile!);
    tag.onerror = reject;
    document.head.append(tag);
  }));

export function Turnstile() {
  const box = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let id: string | undefined;
    let gone = false; // left the page before the script finished loading
    load()
      .then((turnstile) => {
        if (gone || !box.current) return;
        const theme = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
        id = turnstile.render(box.current, { sitekey: SITE_KEY, theme });
      })
      .catch(() => {
        script = undefined; // try again next time
        setFailed(true);
      });
    return () => {
      gone = true;
      if (id) window.turnstile?.remove(id);
    };
  }, []);

  if (failed)
    return (
      <p role='alert' className={styles.error}>
        The form couldn't load. Please email hello@greenide.com instead.
      </p>
    );
  return <div ref={box} />;
}
