import { useId } from 'react';
import './styles.scss';

export interface TextFilterProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hideLabel?: boolean;
}

export function TextFilter({ label, value, onChange, hideLabel = false }: TextFilterProps) {
  const id = useId();
  return (
    <label className="q-field q-text-filter" htmlFor={id}>
      <span className={hideLabel ? 'q-sr-only' : undefined}>{label}</span>
      <input
        id={id}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={`Search ${label.toLowerCase()}`}
      />
    </label>
  );
}
