// FIRST: so it also catches errors thrown
import './lib/tracker'; 
import './lib/analytics';

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from '@tanstack/react-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './lib/query-client';
import { router } from './router';

// IMPORT MAIN CSS TO LAYOUT
import '@fontsource-variable/jost';
import './assets/styles/reset.css';
import './assets/styles/global.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
