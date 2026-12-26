import { api } from '@/lib/http';

// --- DEFINE & EXPORT TYPES ---
// groups they avoid (ids): null = hasn't picked yet (first visit → the picker), [] = picked nothing
export type Preferences = { shop: string; groups: string[] | null };

// PUT /preferences → 204. The server stores them as the "prefs" cookie (see lib/preferences.ts)
export const savePreferences = (preferences: Preferences) =>
  api<null>('/preferences', { method: 'PUT', json: preferences });
