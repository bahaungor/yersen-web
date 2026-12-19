// One ID per browser tab: survives reloads, a new tab gets a new one.
// Sent as X-Session-Id (http.ts), tagged on errors (tracker.ts); the backend logs it as session_id
// so one ID finds a user's errors AND their backend log lines.
// Client-made = for correlation only, never for auth (same rule as the backend's header).

// getRandomValues, not randomUUID: randomUUID only exists on HTTPS/localhost,
// so a plain-HTTP dev URL would crash the app at boot.
// 32 hex chars pass the backend's /^[a-zA-Z0-9_-]{1,64}$/ check.
const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');

const KEY = 'session_id';

export const sessionId = (() => {
  try {
    
    // sessionStorage throws when browser blocks site storage;
    // fall back to per-page-load ID instead of breaking the app.
    let id = sessionStorage.getItem(KEY);
    if (!id) {
      id = newId();
      sessionStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return newId(); // Storage Blocked: New ID Per Page Load
  }
})();