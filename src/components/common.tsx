import { useId, type ReactNode } from 'react';

/** Private, local-only writing field. */
export function NoteField({
  label,
  hint,
  value,
  onChange,
  rows = 4,
  id,
  className = '',
}: {
  label: ReactNode;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  id?: string;
  className?: string;
}) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className={`field ${className}`}>
      <label htmlFor={fid} className="field__label">
        {label}
      </label>
      {hint && (
        <p className="field__hint" id={`${fid}-hint`}>
          {hint}
        </p>
      )}
      <textarea id={fid} rows={rows} value={value} aria-describedby={hint ? `${fid}-hint` : undefined} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
