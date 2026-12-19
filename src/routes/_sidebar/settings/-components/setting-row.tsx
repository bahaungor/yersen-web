import { userMessage } from '@/lib/http';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteSetting, updateSetting, type Setting } from '@/services/settings';

// the editable columns (the "add" form uses them too)
export const FIELDS = [
  { name: 'partName', label: 'Part Name' },
  { name: 'camera', label: 'Camera' },
  { name: 'cvqsCode', label: 'CVQS Code' },
] as const;

// one setting = one row. Field saves when you leave it
export function SettingRow({ setting }: { setting: Setting }) {
  const queryClient = useQueryClient(); // Get The App's Cache
  // Mark Queries That Match queryKey Stale & Refetch Ones On Screen Now
  const inv = () => queryClient.invalidateQueries({queryKey:['settings']});
  // .mutate(…) Runs mutationFn → Runs OnSuccess. isPending True Until End
  const update = useMutation({ mutationFn: updateSetting, onSuccess: inv });
  const remove = useMutation({ mutationFn: deleteSetting, onSuccess: inv });

  return (
    <>
      <div>
        {FIELDS.map(({ name, label }) => (
          <input
            key={`${name}-${setting[name]}`}
            aria-label={`${label} of ${setting.partName}`}
            defaultValue={setting[name]}
            onBlur={ (e) => {
              const input = e.currentTarget;

              // nothing changed
              if (input.value === setting[name]) return;

              update.mutate(
                { id: setting.id, changes: { [name]: input.value } },
                // not saved → show the saved value again
                { onError: () => (input.value = setting[name]) },
              );
            }}
          />
        ))}
        <button type='button'
          aria-label={`Delete ${setting.partName}`}
          disabled={remove.isPending}
          onClick={() => confirm(`Delete ${setting.partName}?`) && remove.mutate(setting.id)}
        >
          🗑️
        </button>
      </div>
      {update.error && <p role='alert'>{userMessage(update.error, 'Not saved. Try again.')}</p>}
      {remove.error && <p role='alert'>{userMessage(remove.error, 'Not deleted. Try again.')}</p>}
    </>
  );
}
