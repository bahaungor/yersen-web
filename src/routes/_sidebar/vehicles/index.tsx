import { createFileRoute, Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { filteredVehiclesQuery, type VehicleFilters } from '@/services/vehicles';
import { PageTitle } from '@/components/page-title/page-title';

// // Live updates (only if you added lib/socket-client.ts):
// import { useEffect } from 'react';
// import { useRouter } from '@tanstack/react-router';
// import { socket } from '@/lib/socket-client';

// Columns to filter, written once `as const` ( 'bodyNo' | 'assyNo' | 'model' )
const FILTERS = [
  { field: 'bodyNo', label: 'Body No' },
  { field: 'assyNo', label: 'Assy No' },
  { field: 'model', label: 'Model' },
] as const satisfies readonly { field: keyof VehicleFilters; label: string }[];

// file routes/_sidebar/vehicles/index.tsx → URL /vehicles
export const Route = createFileRoute('/_sidebar/vehicles/')({
  // Validates Query String (?… part of URL) - URL Is Untrusted Input.
  validateSearch: (search: Record<string, unknown>): VehicleFilters => {
    const filters: VehicleFilters = {};
    for (const { field } of FILTERS) {
      const value = search[field];
      filters[field] = typeof value === 'string' || typeof value === 'number' ? String(value) : undefined;
    }
    return filters;
  },

loaderDeps: ({ search }) => search, // loader re-runs when a filter in the URL changes
loader: ({ context, deps }) => context.queryClient.query({ ...filteredVehiclesQuery(deps), staleTime: 'static' }),

  component: VehicleListPage,
});

function VehicleListPage() {
  // Read Data From Cache (Filled By Loader). Re-Renders When It Refreshes
  const filters = Route.useSearch(); // Get Return Value From validateSearch
  const { data: vehicles } = useSuspenseQuery(filteredVehiclesQuery(filters));
  const navigate = Route.useNavigate();

  // // Live updates (only if you added lib/socket-client.ts)
  // const router = useRouter();
  // useEffect(() => {
  //   const reload = () => router.invalidate();
  //   socket.on('vehicleList', reload);
  //   return () => {
  //     socket.off('vehicleList', reload); // stop listening when page closes
  //   };
  // }, [router]);

  const shown = vehicles.toSorted((a, b) => b.ngCount - a.ngCount); // most NG first

  return (
    <>
      <PageTitle>Vehicles</PageTitle>
      <h1>Vehicles</h1>
      <div>
        {FILTERS.map(({ field, label }) => (
          <input key={field} placeholder={label} aria-label={label}
            value={filters[field] ?? ''}
            // each key press updates URL.
            // replace = no history entry per letter; '' removes it from URL
            onChange={(e) =>
              navigate({
                search: (prev) => ({ ...prev, [field]: e.target.value || undefined }),
                replace: true,
              })
            }
          />
        ))}
      </div>
      {shown.length === 0 && <p>No vehicles match.</p>}
      {shown.map((v) => (
        <div key={v.id}>
          {/* $bodyNo in the path → params is required and type-checked */}
          <Link to='/vehicle/$bodyNo' params={{ bodyNo: v.bodyNo }}>
            {[v.bodyNo, v.assyNo, v.model, v.ngCount, v.inspectionCount].join(' | ')}
          </Link>
          {v.cvqsErrorCount > 0 && ' (CVQS error)'}
        </div>
      ))}
    </>
  );
}
