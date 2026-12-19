import { useState } from 'react';
import { createFileRoute, useBlocker } from '@tanstack/react-router';
import { userMessage } from '@/lib/http';
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { createSetting, settingsQuery, type NewSetting } from '@/services/settings';
import { FIELDS, SettingRow } from './-components/setting-row';
import { PageTitle } from '@/components/page-title/page-title';

// file routes/_sidebar/settings/index.tsx = URL /settings
export const Route = createFileRoute('/_sidebar/settings/')({
  // Fetch Into Cache On Link Hover & Page Show, Unless Already Cached
  loader: ({ context }) => context.queryClient.query({ ...settingsQuery(), staleTime: 'static' }),
  component: SettingsPage,
});

function SettingsPage() {
  // Read Data From Cache (Filled By Loader). Re-Renders When It Refreshes
  const { data: settings } = useSuspenseQuery(settingsQuery());
  const queryClient = useQueryClient(); // Get The App's Cache
  // Mark Queries That Match queryKey Stale & Refetch Ones On Screen Now
  const inv = () => queryClient.invalidateQueries({queryKey:['settings']});
  // .mutate(…) Runs mutationFn → Runs OnSuccess. isPending True Until End
  const create = useMutation({
    mutationFn: createSetting, // The Save Request (Never Auto-Retried)
    onSuccess: inv
  });
  const [dirty, setDirty] = useState(false); // something typed into "add" form, not saved yet

  useBlocker({
    // In-App Navigation: If Unsaved, Ask. Cancel = Stay
    shouldBlockFn: () => dirty && !confirm('You have unsaved changes. Leave anyway?'),
    // Tab Close/Reload: If Unsaved, Browser Shows Its Own Generic Prompt
    enableBeforeUnload: () => dirty,
  });

  return (
    <>
      <PageTitle>Settings</PageTitle>
      <h1>Settings</h1>
      {/* "add" form. No state per field: on submit, FormData reads all the inputs at once */}
      <form
        onInput={() => setDirty(true)}
        onSubmit={ (e) => {
          e.preventDefault(); // Stop the browser's own page reload
          const form = e.currentTarget; // Grab it now: it's gone after the await
          const setting = Object.fromEntries(new FormData(form)) as NewSetting;
          create.mutate(setting, {
            onSuccess: () => {
              form.reset(); // empty the form only if it saved
              setDirty(false);
            },
          });
        }}
      >
        {FIELDS.map(({ name, label }) => (
          <input key={name} name={name} placeholder={label} aria-label={`New ${label}`} required />
        ))}
        <button disabled={create.isPending}>Add</button>
      </form>
      {create.error && <p role='alert'>{userMessage(create.error, 'Could not add. Try again.')}</p>}
      {settings.map((setting) => (
        <SettingRow key={setting.id} setting={setting} />
      ))}
    </>
  );
}
