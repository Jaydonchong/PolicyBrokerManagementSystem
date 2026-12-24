import { useId, useState } from 'react';
import type { SelectOption } from '../Select/Select';
import './styles.scss';

export interface EnumEditorProps {
  options: SelectOption[];
  onAdd: (label: string) => void;
  onRemove: (value: string) => void;
}

export function EnumEditor({ options, onAdd, onRemove }: EnumEditorProps) {
  const id = useId();
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  function addOption() {
    const label = draft.trim();
    if (!label) return;
    if (options.some((option) => option.label.toLowerCase() === label.toLowerCase())) {
      setError('This value already exists.');
      return;
    }
    onAdd(label);
    setDraft('');
    setError('');
  }
  return (
    <div className="q-enum">
      <div className="q-chips">
        {options.map((option) => (
          <span className="q-chip" key={option.value}>
            {option.label}
            <button
              type="button"
              aria-label={`Remove ${option.label}`}
              onClick={() => onRemove(option.value)}
            >
              ×
            </button>
          </span>
        ))}
      </div>
      <div className="q-field">
        <label htmlFor={id}>New option value</label>
        <div className="q-inline">
          <input
            id={id}
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              setError('');
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                addOption();
              }
            }}
          />
          <button className="q-button" type="button" onClick={addOption} disabled={!draft.trim()}>
            Add
          </button>
        </div>
      </div>
      {error && (
        <small className="q-error" role="alert">
          {error}
        </small>
      )}
    </div>
  );
}
