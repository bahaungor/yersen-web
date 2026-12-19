import { api } from '@/lib/http';
import { queryOptions } from '@tanstack/react-query';

// --- DEFINE & EXPORT TYPES ---
export type Setting = {
  id: string;
  partName: string;
  camera: string;
  cvqsCode: string;
};

export type NewSetting = Omit<Setting, 'id'>;

// -- DEFINE SERVER CALLS & ADD OPTIONAL CANCEL SIGNAL TO GET REQUESTS --
export const getSettings = (signal?: AbortSignal) => 
  api<Setting[]>('/settings', { signal });

export const createSetting = (setting: NewSetting) =>
  api<Setting>('/settings', { method: 'POST', json: setting });

export const updateSetting = ({ id, changes }: { id: string; changes: Partial<NewSetting> }) =>
  api<Setting>(`/settings/${encodeURIComponent(id)}`, { method: 'PATCH', json: changes });

export const deleteSetting = (id: string) =>
  api<null>(`/settings/${encodeURIComponent(id)}`, { method: 'DELETE' });

//-- DEFINE QUERIES FOR READS (CACHED/RETRIED/REFRESHED. USED BY LOADER) --
export const settingsQuery = () =>
  queryOptions({
    queryKey: ['settings'],
    queryFn: ({ signal }) => getSettings(signal),
  });