import type { ReactNode } from 'react';
import { createFileRoute, Outlet } from '@tanstack/react-router';
import Footer from '@/components/footer/footer';
import { PageError } from '@/components/page-error/page-error';
import TabBar from '@/components/tab-bar/tab-bar';
import styles from './route.module.css';

// Every page inside routes/_plain/ is shown inside this layout. Each page brings its own <Header>
export const Route = createFileRoute('/_plain')({
  component: () => (
    <Shell>
      <Outlet />
    </Shell>
  ),
  // Layout itself failed: same shell, error inside it (pages' errors show via <Outlet />)
  errorComponent: (props) => (
    <Shell>
      <PageError {...props} />
    </Shell>
  ),
});

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className={styles.shell}>
      <div className={styles.content}>
        <main className={styles.main}>{children}</main>
        <Footer />
      </div>
      <TabBar />
    </div>
  );
}
