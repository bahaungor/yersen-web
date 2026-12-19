import { api, HttpError } from '@/lib/http';
import { queryOptions } from '@tanstack/react-query';

// --- DEFINE & EXPORT TYPES ---
export type User = { id: string; name: string };
export type CodeLogin = { email: string; code: string };

// --- DEFINE SERVER CALLS (OPTION #2: EMAIL CODE) ---
// Every call can also fail with 400 EMAIL_INVALID or 429 TOO_MANY_ATTEMPTS

// GET /api/auth/me:
//  → 200 user
//  → 401 not logged in (lib/auth.ts turns 401 into "nobody")
export const getMe = async (signal?: AbortSignal): Promise<User | null> => {
  try {
    return await api<User>('/auth/me', { signal });
  } catch (error) {
    if (error instanceof HttpError && error.status === 401) return null;
    // offline / 5xx: the error screen shows it ("Try again" asks again)
    throw error;
  }
};

// POST /api/auth/logout:
//  → 204, the session is deleted
export const logOut = () =>
  api<null>('/auth/logout', { method: 'POST' });

// POST /api/auth/email-code:
//  → 204. Emails a 6-digit code (works for 10 minutes)
export const sendLoginCode = (email: string) =>
  api<null>('/auth/email-code', { method: 'POST', json: { email } });

// POST /api/auth/email-code/verify:
//  → 200 user + sets the cookie (first login creates the account)
//  → 401 CODE_INVALID
export const verifyLoginCode = (login: CodeLogin) =>
  api<User>('/auth/email-code/verify', { method: 'POST', json: login });

// POST /api/auth/email-code/check:
//  → 204 the code is right and unused (does NOT log in)
//  → 401 CODE_INVALID (used, replaced by a newer code, or expired)
export const checkLoginCode = (login: CodeLogin) =>
  api<null>('/auth/email-code/check', { method: 'POST', json: login });


//-- DEFINE QUERIES FOR READS (CACHED/RETRIED/REFRESHED. USED BY LOADER) --
// Who is logged in. Never stale: server checks cookie on every call 
// anyway and a 401 anywhere ends the session (lib/auth.ts)
export const meQuery = () =>
  queryOptions({
    queryKey: ['me'],
    queryFn: ({ signal }) => getMe(signal),
    staleTime: Infinity,
  });