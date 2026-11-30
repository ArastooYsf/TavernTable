import { useTranslation } from 'react-i18next';

interface Props<T extends string> { label: string; value: T; options: readonly T[]; i18nPrefix?: string; labels?: Record<string, string>; onChange: (v: T) => void; hint?: string }

export function Choice<T extends string>({ label, value, options, i18nPrefix = 'fl', labels, onChange, hint }: Props<T>) {
  const { t } = useTranslation();
  return (
    <fieldset className="choice">
      <legend>{label}</legend>
      <div role="radiogroup" className="seg">
        {options.map((o) => (
          <button key={o} role="radio" aria-checked={value === o} onClick={() => onChange(o)}>
            {labels?.[o] ?? t(`${i18nPrefix}.${o}`)}
          </button>
        ))}
      </div>
      {hint && <small>{hint}</small>}
    </fieldset>
  );
}
