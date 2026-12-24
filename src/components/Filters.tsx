import type { Filters as Value } from '../lib/view';

interface Props { value: Value; states: string[]; statuses: string[]; onChange: (v: Value) => void }

export function Filters({ value, states, statuses, onChange }: Props) {
  const fields = [['state', 'State', 'All states', states], ['status', 'Status', 'All statuses', statuses]] as const;
  return (
    <div className="grid grid-cols-2 gap-3 sm:flex">
      {fields.map(([key, label, all, options]) => (
        <label key={key} className="text-sm font-semibold text-muted">
          {label}
          <select
            className="mt-1 block w-full cursor-pointer rounded-md border border-line bg-white px-4 py-2 text-sm font-medium text-ink transition hover:border-brand sm:w-52"
            value={value[key]}
            onChange={(e) => onChange({ ...value, [key]: e.target.value })}
          >
            <option value="">{all}</option>
            {options.map((o) => <option key={o}>{o}</option>)}
          </select>
        </label>
      ))}
    </div>
  );
}
