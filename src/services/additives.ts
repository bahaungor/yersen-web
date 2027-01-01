import { api } from '@/lib/http';
import { queryOptions } from '@tanstack/react-query';

// --- DEFINE & EXPORT TYPES ---
// Texts come from the API's utils/groups.json. more = how many others the group has besides the ones in `hint`
export type AdditiveGroup = {
  id: string;
  label: string;
  hint: string;
  more: number;
  // the "?" card. facts = only what an authority decided (WHO, EFSA, the law); studies = links, never our own summary
  about: string;
  facts: { text: string; links: string[] }[];
  studies: string[];
};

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
