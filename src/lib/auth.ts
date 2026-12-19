import { redirect, type ParsedLocation } from '@tanstack/react-router';
import { queryClient } from './query-client';
import { meQuery, type User } from '@/services/auth'; // meQuery to be defined

// Who is logged in = the ['me'] query (services/auth.ts).
// The server keeps the session in an httpOnly cookie
// JS can't read it, so malicious script can't steal it.
// The cache only remembers the answer.
// The same file for both login options
const ME = meQuery().queryKey;

// 401 resp while logged in = session ended (expired, logged out in other tab)
// Reload on /login: clean start w/ nothing in memory & back here after login
addEventListener('http:401', () => {
  // not logged in (e.g. a wrong password or code): nothing to end
  if (!queryClient.getQueryData(ME)) return;

  // forget everything now: second 401 arriving at the same time finds nobody
  queryClient.clear();

  location.assign(`/login?redirect=${encodeURIComponent(location.pathname + location.search)}`);
});

// beforeLoad of any layout/page needs login. Not logged in → /login redirect
export const requireLogin = async ({ location }: { location: ParsedLocation }) => {
  if (!(await queryClient.query({ ...meQuery(), staleTime: 'static' })))
    throw redirect({ to: '/login', search: { redirect: location.href } });
};

// After successful login call: remember who it is (server already set cookie)
export const setUser = (user: User) => queryClient.setQueryData(ME, user);

// After logout: nobody is logged in on this browser
export const clearUser = () => queryClient.setQueryData(ME, null);


