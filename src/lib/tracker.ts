import * as Sentry from '@sentry/browser';
import { HttpError } from './http';
import { sessionId } from './session';

// Sends browser bugs and crashes to GlitchTip (it speaks Sentry's protocol). main.tsx imports this FIRST;
// no other file imports it. Hears uncaught errors, unhandled promise rejections and every reportError().
// No DSN (e.g. local dev) = off: reportError() then only logs to the console
const dsn = import.meta.env.VITE_GLITCHTIP_DSN;

if (dsn) {
  Sentry.init({
    dsn,
    tunnel: '/api/v1/tunnel', // through our own API: same address as the app so ad blockers don't stop it
    environment: import.meta.env.MODE,
    release: import.meta.env.VITE_APP_VERSION, // the SAME value the build uploads the source maps under
    // errors only: no session pings, no reports about dropped events (GlitchTip doesn't use them)
    integrations: (defaults) => defaults.filter((i) => i.name !== 'BrowserSession'),
    sendClientReports: false,
    // errors from browser extensions running on the page: not your bug
    denyUrls: [/^(chrome|moz|safari(-web)?)-extension:\/\//],
    // API errors: the backend already logs them (same request ID). Only bugs and crashes go through
    // Dropped: 5xx (the backend logs it, same request ID) and offline (not a bug).
    // Kept: a 4xx without a code, e.g. calling an endpoint that isn't deployed = a bug
    beforeSend: (event, hint) => {
      const e = hint.originalException;
      return e instanceof HttpError && (e.status === 0 || e.status >= 500) ? null : event;
    },
  });
  // same ID as X-Session-Id header: one search finds a user's browser errors AND their backend log lines
  Sentry.setTag('session_id', sessionId);
}
