import { useMutation, useQueryClient, useSuspenseQueries } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { userMessage } from '@/lib/http';

import { settingsQuery  } from '@/services/settings';
import { vehicleQuery, judge } from '@/services/vehicles';
import { PageTitle } from '@/components/page-title/page-title';

import { useEffect } from 'react';
import { useUiStore } from '@/lib/store';

// file routes/_sidebar/vehicle/$bodyNo/index.tsx = URL /vehicle/968
export const Route = createFileRoute('/_sidebar/vehicle/$bodyNo/')({
  // Fetch Into Cache On Link Hover & Page Show, Unless Already Cached
  // Either fails (after retries) → the whole page fails → the error screen
  loader: ({ params, context: { queryClient } }) =>
    Promise.all([
     queryClient.query({...vehicleQuery(params.bodyNo),staleTime:'static'}),
     queryClient.query({ ...settingsQuery(), staleTime: 'static' }),
    ]),
  component: VehiclePage,
});

function VehiclePage() {
  const { bodyNo } = Route.useParams(); // Get $ Values From URL Path
  // Read Data From Cache (Filled By Loader). Re-Renders When It Refreshes
  const [{ data: vehicle }, { data: settings }] = useSuspenseQueries({ queries: [vehicleQuery(bodyNo), settingsQuery()] });

  // Record this vehicle in the sidebar's "recently opened" list
  useEffect(() => useUiStore.getState().addRecentVehicle(bodyNo), [bodyNo]);

  const queryClient = useQueryClient(); // Get The App's Cache
  const save = useMutation({
    mutationFn: judge, // The Save Request (Never Auto-Retried)
    // After Save: Queries Whose Key Starts With queryKey Go Stale
    // Those On Screen Refetch; isPending Stays True Until They Finish
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vehicles'] }),
  });

  const inspections = vehicle.inspections.toSorted(
    (a, b) => Number(b.judgement === 'NG') - Number(a.judgement === 'NG'),
  ); // NG first

  return (
    <>
      <PageTitle>{vehicle.bodyNo}</PageTitle>
      <div>
        {vehicle.prevBodyNo && (
          <Link
            to='/vehicle/$bodyNo'
            params={{ bodyNo: vehicle.prevBodyNo }}
            aria-label='Previous vehicle'
          >
            ◀
          </Link>
        )}{' '}
        <h1 style={{ display: 'inline' }}>{vehicle.bodyNo}</h1> | Assy: {vehicle.assyNo} | Model:{' '}
        {vehicle.model} | NG: {vehicle.ngCount}{' '}
        {vehicle.nextBodyNo && (
          <Link
            to='/vehicle/$bodyNo'
            params={{ bodyNo: vehicle.nextBodyNo }}
            aria-label='Next vehicle'
          >
            ▶
          </Link>
        )}
      </div>
      {save.error && <p role='alert'>{userMessage(save.error, 'Not saved. Try again.')}</p>}
      {inspections.map((i) => {
        const setting = settings.find((s) => s.partName === i.part);
        return (
          <div key={i.part}>
            <span>
              {i.part} | STD: {i.std} | PRED: {i.pred} | Camera: {setting?.camera ?? '—'} |{' '}
              {i.judgement || 'pending'}{' '}
            </span>
            {(['OK', 'NG'] as const).map((judgement) => (
              <button
                key={judgement}
                type='button'
                disabled={save.isPending}
                onClick={() => save.mutate({ bodyNo: vehicle.bodyNo, part: i.part, judgement })}
              >
                {judgement}
              </button>
            ))}
          </div>
        );
      })}
    </>
  );
}
