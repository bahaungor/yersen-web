import { createRouter } from '@tanstack/react-router';
import { routeTree } from './routeTree.gen'; // written by TanStack Router from src/routes/
import Loading from './components/loading/loading';
import { PageError } from '@/components/page-error/page-error';
import { queryClient } from './lib/query-client';

export const router = createRouter({
  routeTree,
  defaultPreload: 'intent', // Hovering a <Link> starts loading that page
  defaultPendingComponent: Loading, // shown when a page takes over 1s to load
  scrollRestoration: true,  // A new page starts at the top, Back returns to where you were
  defaultErrorComponent: PageError, // Every page w/o its own errorComponent uses this
  // Handed to every loader as context.queryClient
  context: { queryClient },
  // TanStack Query decides when data is stale; the router 
  // just asks it every time
  defaultPreloadStaleTime: 0,
});

// Lets TypeScript check every <Link to>, URL/search params & loader data against real routes
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}