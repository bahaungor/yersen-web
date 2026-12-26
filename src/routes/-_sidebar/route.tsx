import type { ReactNode } from 'react';
import { createFileRoute, Outlet } from '@tanstack/react-router';
import Footer from '@/components/footer/footer';
import Header from '@/components/header/header';
import { PageError } from '@/components/page-error/page-error';
import { Menubtn, Sidebar } from '@/components/sidebar/sidebar';
import { useUiStore } from '@/lib/store';
import { requireLogin } from '@/lib/auth';

// Every page inside routes/_sidebar/ is shown inside this layout
export const Route = createFileRoute('/_sidebar')({
  component: () => <SidebarShell><Outlet /></SidebarShell>,
  // Layout itself failed: same shell, error inside it
  errorComponent: (props) => <SidebarShell><PageError {...props} /></SidebarShell>,
  beforeLoad: requireLogin, // Every page in this layout needs a login
});

function SidebarShell({ children }: { children: ReactNode }) {
  // Read Only This Field From Store So It Re-renders Only When It Changes
  const sidebarOpen = useUiStore((state) => state.sidebarOpen);
  const toggleSidebar = useUiStore((state) => state.toggleSidebar);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Header menu={<Menubtn toggleSidebar={toggleSidebar} />} />
      <div style={{ flex: 1, display: 'flex' }}>
        {sidebarOpen && <Sidebar />}
        <main style={{ flex: 13 }}>{children}</main>
      </div>
      <Footer />
    </div>
  );
}