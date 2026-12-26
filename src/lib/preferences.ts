import { create } from 'zustand';
import { savePreferences, type Preferences } from '@/services/preferences';

// The visitor's shop + what they avoid. No login needed: the browser keeps them in the "prefs" cookie.
// The SERVER writes that cookie (PUT /preferences) because Safari deletes what page scripts store after
// 7 days without a visit, but keeps cookies the server sets. This file only reads it, once, at startup
const fromCookie = (): Preferences => {
  try {
    const raw = document.cookie.match(/(?:^|; )prefs=([^;]*)/)?.[1];
    const saved = raw && JSON.parse(decodeURIComponent(raw));
    if (typeof saved?.shop === 'string')
      return { shop: saved.shop, groups: Array.isArray(saved.groups) ? saved.groups : null };
  } catch {} // unreadable cookie = first visit
  return { shop: '', groups: null };
};

export const usePreferences = create<
  Preferences & { save: (changes: Partial<Preferences>) => void }
>()((set, get) => ({
  ...fromCookie(),
  save: (changes) => {
    set(changes); // the screen follows at once
    const { shop, groups } = get();
    // failed = only forgotten after a reload, nothing else breaks. Offline/5xx: the tracker drops it
    savePreferences({ shop, groups }).catch(reportError);
  },
}));
