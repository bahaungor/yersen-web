import { useState } from 'react';
import { useRouter } from '@tanstack/react-router';
import { isUserError } from './http';

// Only for SAVES (create/update/delete). Reading data is loader's job.
// It runs the save, then reloads page's data (page's loaders run again),
// so screen shows what server now has. Also expose pending/error states.
// Usage in a component:
//   const save = useAction(fn);
//   save.run(args) → true if saved.
//   save.pending / save.error for screen (disable button or show msg)
export function useAction<A extends unknown[]>(fn: (...args: A) => Promise<unknown>) {
  // Hook That Gives You Access To Router Instance
  const router = useRouter();

  const [pending, setPending] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const run = async (...args: A) => {
    setPending(true);
    setError(null);
    try {
      await fn(...args);
      await router.invalidate(); // Re-run Current Page's Data Loaders
      return true;
    } catch (err) {
      // wrong password, taken email…: expected, the backend logs them
      if (!isUserError(err)) reportError(err); // → your error tracker
      setError(err as Error);
      return false;
    } finally {
      setPending(false);
    }
  };

  // clear a leftover error (e.g. user switched to a different email)
  const reset = () => setError(null);
  
  return { run, pending, error, reset };
}