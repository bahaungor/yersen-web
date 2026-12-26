import { api } from '@/lib/http';
import { queryOptions } from '@tanstack/react-query';

// --- DEFINE & EXPORT TYPES ---
export type AdditiveGroup = { id: string; label: string; hint: string; codes: string[] };
export type Additives = { groups: AdditiveGroup[]; names: Record<string, string> }; // code → Turkish name

// -- DEFINE SERVER CALLS --
// GET /additives: the same list the scraper uses, so screen and data never disagree
export const getAdditives = (signal?: AbortSignal) => api<Additives>('/additives', { signal });

//-- DEFINE QUERIES FOR READS --
// Changes only when the API is deployed
export const additivesQuery = () =>
  queryOptions({
    queryKey: ['additives'],
    queryFn: ({ signal }) => getAdditives(signal),
    staleTime: Infinity,
  });
