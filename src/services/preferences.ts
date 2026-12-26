import { api } from '@/lib/http';

// --- DEFINE & EXPORT TYPES ---
// avoid: null = hasn't picked yet (first visit → the picker), [] = picked nothing
export type Preferences = { shop: string; avoid: string[] | null };

// PUT /preferences → 204. The server stores them as the "prefs" cookie (see lib/preferences.ts)
export const savePreferences = (preferences: Preferences) =>
  api<null>('/preferences', { method: 'PUT', json: preferences });
