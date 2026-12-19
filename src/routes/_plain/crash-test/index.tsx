
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { HttpError } from '@/lib/http';
import { PageTitle } from '@/components/page-title/page-title';

// EXAMPLE (delete when done): URL /crash-test. Each button makes one kind of error.
// GlitchTip must get the first three, with YOUR file names and lines, and never the two API errors
export const Route = createFileRoute('/_plain/crash-test/')({
  component: CrashTestPage,
});

// throws while React draws it → PageError shows "Something went wrong" and reports it
function CrashInRender(): never {
  throw new Error('Test: crash in render');
}

function CrashTestPage() {
  const [crash, setCrash] = useState(false);

  // a failed save, like a real one: query-client.ts reports it, the tracker drops it (API error).
  // Simulated: the exact error http.ts throws for that status, so no test endpoint is needed
  const apiError = useMutation({
    mutationFn: async (status: number) => {
      throw new HttpError(`Test: API ${status}`, { status });
    },
  });

  return (
    <>
      <PageTitle>Crash test</PageTitle>
      <h1>Crash test</h1>
      {crash && <CrashInRender />}
      <button type='button' onClick={() => setCrash(true)}>
        Crash in render
      </button>
      {/* no error screen for these two: the page keeps working, the tracker hears them directly */}
      <button type='button' onClick={() => { throw new Error('Test: crash in a click'); }}>
        Crash in a click
      </button>
      <button type='button' onClick={() => void Promise.reject(new Error('Test: unhandled promise rejection'))}>
        Unhandled promise rejection
      </button>
      <button type='button' onClick={() => apiError.mutate(500)}>
        API 500
      </button>
      <button type='button' onClick={() => apiError.mutate(404)}>
        API 404
      </button>
    </>
  );
}
