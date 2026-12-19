import { queryClient } from './query-client';
import { meQuery, type User } from '@/services/auth';

// The ONLY file that knows the tool: switching tools = rewrite this file (+ the infra HTTPRoute).
// Loaded from our OWN domain (/api/insights/*, routed to internal Umami): ad blockers and company
// proxies don't block it, and the Umami dashboard is never public.
// In-app page changes are counted by tool itself (it watches the browser history): no router code.
// Umami's own speed and error tracking stay OFF on purpose: Web Vitals and GlitchTip do those jobs
// main.tsx imports this; no other file does
const siteId = import.meta.env.VITE_ANALYTICS_SITE_ID;

// ----- OPTION: heatmaps & session replays (Umami's recorder, ~60 KB) -----
// 'true' = loaded; WHAT it records (heatmaps, replays, sample rates) set in Umami's UI, no deploy
// Not 'true' = never downloaded: zero cost. Replays record what users SEE: like IDENTIFY_USERS 
// below so get company approval and tell users before switching replays on
const RECORDER = import.meta.env.VITE_ANALYTICS_RECORDER === 'true';

// ----- OPTION: tie visits to the LOGGED-IN user (product analytics: "who used what") -----
// false (default) = anonymous visitors only: no personal data so no need to consent banner/notice 
// true = also sends internal user ID (never name or email). That IS personal data under GDPR/KVKK:
// get company approval and tell users (e.g. in the privacy notice) BEFORE switching it on
const IDENTIFY_USERS = false;

declare global {
  interface Window {
    umami?: { identify: (id: string) => void };
  }
}

// Adds an Umami script from /api/insights/. It sends to /api/insights/api/... (same folder)
const addScript = (file: string, id: string) => {
  const script = document.createElement('script');
  script.defer = true;
  script.src = `/api/insights/${file}`;
  script.dataset.websiteId = id;
  const loaded = new Promise((resolve) => (script.onload = resolve));
  return { script, loaded, add: () => document.head.append(script) };
};

if (siteId) {
  const tracker = addScript('script.js', siteId);
  tracker.script.dataset.tag = import.meta.env.VITE_APP_VERSION; // every visit tagged with release
  // path only: query strings can hold personal data, and typing in a filter isn't a new page
  tracker.script.dataset.excludeSearch = 'true';
  tracker.script.dataset.excludeHash = 'true';
  tracker.script.dataset.performance = 'true'; // Web Vitals (LCP, INP, CLS, FCP, TTFB), tagged with release
  tracker.add();

  if (RECORDER) {
    // After the tracker (the recorder joins the tracker's visit) and when the browser is idle:
    // the 60 KB never competes with the app's own first load (protects LCP/INP)
    const whenIdle = (run: () => void) =>
      'requestIdleCallback' in window ? requestIdleCallback(run) : setTimeout(run, 2000);
    tracker.loaded.then(() => whenIdle(addScript('h.js', siteId).add)); // h.js = recorder.js (see HTTPRoute)
  }

  if (IDENTIFY_USERS) {
    // Follow "who is logged in" where app already keeps it (the ['me'] query, see lib/auth.ts):
    // login → identify. Nothing in the login code knows about analytics.
    // ponytail: tracker has no "forget user": after logout, the visit stays under the old ID until
    // next login or a reload. Fine for a logged-in-only app; reload on logout if that ever matters
    let identified: string | undefined;
    queryClient.getQueryCache().subscribe(({ query }) => {
      if (query.queryHash !== JSON.stringify(meQuery().queryKey)) return;
      const user = query.state.data as User | null | undefined;
      if (!user || user.id === identified) return;
      identified = user.id;
      tracker.loaded.then(() => window.umami?.identify(user.id));
    });
  }
}
