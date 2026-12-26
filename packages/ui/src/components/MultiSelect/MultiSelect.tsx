import { useId, useState, type KeyboardEvent } from 'react';
import type { SelectOption } from '../Select/Select';
import './styles.scss';

export interface MultiSelectProps {
  label: string;
  options: SelectOption[];
  value: string[];
  onChange: (values: string[]) => void;
  searchable?: boolean;
}

export function MultiSelect({
  label,
  options,
  value,
  onChange,
  searchable = true,
}: MultiSelectProps) {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(-1);
  const selected = value
    .map((key) => options.find((option) => option.value === key))
    .filter((option): option is SelectOption => Boolean(option));
  const filtered = options.filter((option) =>
    option.label.toLowerCase().includes(query.trim().toLowerCase()),
  );
  function toggle(key: string) {
    onChange(value.includes(key) ? value.filter((item) => item !== key) : [...value, key]);
  }
  function handleKey(event: KeyboardEvent) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setFocused(true);
      if (!filtered.length) return;
      setActive((index) =>
        Math.max(0, Math.min(filtered.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1))),
      );
    }
    if (event.key === 'Enter' && focused && filtered[active]) {
      event.preventDefault();
      toggle(filtered[active].value);
    }
  }
  return (
    <div
      className="q-field q-picker"
      onFocus={() => setFocused(true)}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && focused) {
          event.stopPropagation();
          event.currentTarget.querySelector<HTMLElement>('[role="combobox"]')?.focus();
          setFocused(false);
          setQuery('');
          setActive(-1);
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setFocused(false);
          setQuery('');
          setActive(-1);
        }
      }}
    >
      <label htmlFor={id}>{label}</label>
      <div className="q-control q-multi-control">
        {selected.slice(0, 3).map((option) => (
          <span className="q-chip" key={option.value}>
            {option.label}
            <button
              type="button"
              aria-label={`Remove ${option.label}`}
              onClick={() => toggle(option.value)}
            >
              ×
            </button>
          </span>
        ))}
        {selected.length > 3 && <span className="q-chip q-count">+{selected.length - 3}</span>}
        {searchable ? (
          <input
            id={id}
            role="combobox"
            aria-expanded={focused}
            aria-controls={`${id}-options`}
            aria-autocomplete="list"
            aria-activedescendant={focused && active >= 0 ? `${id}-option-${active}` : undefined}
            value={query}
            placeholder={selected.length ? '' : 'Select options'}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(-1);
              setFocused(true);
            }}
            onKeyDown={handleKey}
            onClick={() => setFocused(true)}
          />
        ) : (
          <button
            id={id}
            type="button"
            className="q-multi-trigger"
            role="combobox"
            aria-expanded={focused}
            aria-controls={`${id}-options`}
            onKeyDown={handleKey}
            onClick={() => setFocused(true)}
          >
            ⌄
          </button>
        )}
      </div>
      {focused && (
        <div className="q-menu">
          <div className="q-multi-actions">
            <button
              type="button"
              className="q-link-button"
              onClick={() => onChange(options.map((option) => option.value))}
            >
              Select all
            </button>
            <button type="button" className="q-link-button" onClick={() => onChange([])}>
              Clear all
            </button>
          </div>
          <div id={`${id}-options`} role="listbox" aria-label={label} aria-multiselectable="true">
            {!filtered.length && <div className="q-menu-empty">No matching options</div>}
            {filtered.map((option, index) => (
              <div
                key={option.value}
                id={`${id}-option-${index}`}
                role="option"
                aria-selected={value.includes(option.value)}
                className={`q-option ${active === index ? 'q-active' : ''}`}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => toggle(option.value)}
              >
                {option.label}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
