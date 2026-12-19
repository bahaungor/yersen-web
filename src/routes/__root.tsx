import type { QueryClient } from '@tanstack/react-query';
import { createRootRouteWithContext } from '@tanstack/react-router';
import Footer from '@/components/footer/footer';
import Header from '@/components/header/header';
import { NotFound } from '@/components/not-found/not-found';
import { RootError } from '@/components/root-error/root-error';

// The top of every page. It has NO layout: each layout has its own folder (routes/_sidebar/, ...)
export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  notFoundComponent: RootNotFound, // an unknown URL
  errorComponent: RootError, // Last stop for errors no page handled
});

// Not-found page shows outside every layout, so it brings its own header and footer (no sidebar)
function RootNotFound() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Header />
      <main style={{ flex: 1 }}>
        <NotFound />
      </main>
      <Footer />
    </div>
  );
}