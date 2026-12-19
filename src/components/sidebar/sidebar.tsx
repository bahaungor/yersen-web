import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useRouter } from '@tanstack/react-router';
import { clearUser } from '@/lib/auth';
import { logOut } from '@/services/auth';
import { useUiStore } from '@/lib/store';
import styles from './sidebar.module.css';

// EXPOSE FUNCTION TO HANDLE EVENTS OUTSIDE COMPONENT FILE
// USAGE → <Header menu={<Menubtn toggleSidebar={toggleSidebar} />} />
export function Menubtn({ toggleSidebar }: { toggleSidebar: () => void }) {
  return (
    <button type='button' className={styles.menubtn} onClick={toggleSidebar} aria-label='Menu'>
      <svg width='20' height='20' viewBox='0 0 24 24' aria-hidden='true'>
        <path d='M4 6h16M4 12h16M4 18h16' />
      </svg>
    </button>
  );
}

export function Sidebar() {
  const router = useRouter();
  const queryClient = useQueryClient();

  // Read Only This Field From Store So It Re-renders Only When It Changes
  const recentVehicles = useUiStore((state) => state.recentVehicles);

  const logout = useMutation({
    mutationFn: logOut,
    onSuccess: async () => {
      // 1. Nobody is logged in
      clearUser();

      // 2. User's list goes too. Outside component's render: getState().
      // sidebarOpen is a device preference: it stays
      useUiStore.getState().clearRecentVehicles();

      // 3. Leave: requireLogin runs again → /login
      await router.invalidate();

      // 4. THEN empty the cache: next user must not see this user's data
      //Emptying first would make the page on screen fetch its data again
      queryClient.clear();
    },
  });

  return (
    <nav className={styles.sidebar} aria-label='App'>
      <Link to='/' activeOptions={{ exact: true }}>
        Home
      </Link>
      <Link to='/about'>About</Link>
      {recentVehicles.length > 0 && (
        <nav aria-label='Recently opened'>
          {recentVehicles.map((bodyNo) => (
            <Link key={bodyNo} to='/vehicle/$bodyNo' params={{ bodyNo }}>
              {bodyNo}
            </Link>
          ))}
        </nav>
      )}
      <button type='button' disabled={logout.isPending} onClick={() => logout.mutate()}>
        Log out
      </button>
    </nav>
  );
}
