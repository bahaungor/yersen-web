import { api } from '@/lib/http';
import { queryOptions } from '@tanstack/react-query';

// --- DEFINE & EXPORT TYPES ---
export type AdditiveGroup = { id: string; label: string; hint: string };

// -- DEFINE SERVER CALLS --
// GET /additives: the groups people can avoid. What is in them stays on the server
export const getAdditives = (signal?: AbortSignal) =>
  api<AdditiveGroup[]>('/additives', { signal });

//-- DEFINE QUERIES FOR READS --
// Changes only when the API is deployed
export const additivesQuery = () =>
  queryOptions({
    queryKey: ['additives'],
    queryFn: ({ signal }) => getAdditives(signal),
    staleTime: Infinity,
  });
