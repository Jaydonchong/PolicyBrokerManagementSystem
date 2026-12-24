import { useId } from 'react';
import './styles.scss';

export interface TextFilterProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export function TextFilter({ label, value, onChange }: TextFilterProps) {
  const id = useId();
  return (
    <label className="q-field q-text-filter" htmlFor={id}>
      <span>{label}</span>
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
