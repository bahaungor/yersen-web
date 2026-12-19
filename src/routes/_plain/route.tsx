import type { ReactNode } from 'react';
import { createFileRoute, Outlet } from '@tanstack/react-router';
import Footer from '@/components/footer/footer';
import Header from '@/components/header/header';
import { PageError } from '@/components/page-error/page-error';

// Every page inside routes/_plain/ is shown inside this layout.
export const Route = createFileRoute('/_plain')({
  component: () => <PlainShell><Outlet /></PlainShell>,
  // Layout itself failed: same shell, error inside it (pages' errors show via <Outlet />)
  errorComponent: (props) => <PlainShell><PageError {...props} /></PlainShell>,
});

function PlainShell({ children }: { children: ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Header />
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>{children}</main>
      <Footer />
    </div>
  );
}