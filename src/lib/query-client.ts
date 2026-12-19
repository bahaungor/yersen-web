import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { HttpError, isUserError } from './http';

// Worth asking again: no answer (offline, timeout) or server error.
// A 4xx answers the same every time
const worthRetrying = (error: Error) =>
  error instanceof HttpError && (error.status === 0 || error.status >= 500);

// ONE cache for the whole app: the router's loaders and the pages both read from it
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Data counts as fresh for 30s: loader fetches, page reuses it, Back is instant
      staleTime: 30_000,

      // Up to 2 more tries, 1 s then 2 s apart
      retry: (failureCount, error) => failureCount < 2 && worthRetrying(error),

      // Default (online) waits silently while offline; we want HttpError(0) → "Try again"
      networkMode: 'always',
    },
    mutations: {
      networkMode: 'always', // same: save while offline fails at once instead of hanging
      // no retry (the default): save is never repeated by itself, it might run twice
    },
  },

  queryCache: new QueryCache({
    onError: (error, query) => {
      // Background refresh failed, old data still shown → no error screen, so report here
      // First load failed → the error screen reports it, so skip
      if (query.state.data !== undefined) reportError(error);
    },
  }),

  mutationCache: new MutationCache({
    // A save fails → the page shows a message but doesn't report it, so report it here.
    // wrong password, taken email…: expected, the backend logs them
    onError: (error) => { if (!isUserError(error)) reportError(error); },
  }),
});
