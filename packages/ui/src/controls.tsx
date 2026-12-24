import { useId, useState, type KeyboardEvent } from 'react';

export interface TextFilterProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export function TextFilter({ label, value, onChange }: TextFilterProps) {
  const id = useId();
  return (
    <label className="q-field" htmlFor={id}>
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

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
}

export interface SelectProps {
  label: string;
  options: SelectOption[];
  value: string | null;
  onChange: (value: string | null) => void;
  searchable?: boolean;
  display?: 'text' | 'chip' | 'user';
}

function OptionLabel({
  option,
  display,
}: {
  option: SelectOption;
  display: SelectProps['display'];
}) {
  if (display === 'chip') return <span className="q-chip">{option.label}</span>;
  if (display === 'user')
    return (
      <span className="q-user-label">
        <strong>{option.label}</strong>
        <small>{option.description}</small>
      </span>
    );
  return <span>{option.label}</span>;
}

export function Select({
  label,
  options,
  value,
  onChange,
  searchable = false,
  display = 'text',
}: SelectProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(-1);
  const selected = options.find((option) => option.value === value);
  const filtered = options.filter((option) =>
    option.label.toLowerCase().includes(query.toLowerCase()),
  );
  function choose(option: SelectOption) {
    onChange(option.value);
    setOpen(false);
    setQuery('');
    setActive(-1);
  }
  function handleKey(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      setOpen(false);
      setQuery('');
      setActive(-1);
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      setActive((index) =>
        Math.max(0, Math.min(filtered.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1))),
      );
    }
    if (event.key === 'Enter' && open && filtered[active]) {
      event.preventDefault();
      choose(filtered[active]);
    }
  }
  return (
    <div
      className="q-field q-picker"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
          setQuery('');
          setActive(-1);
        }
      }}
    >
      <label htmlFor={id}>{label}</label>
      {searchable ? (
        <input
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-options`}
          aria-autocomplete="list"
          aria-activedescendant={open && active >= 0 ? `${id}-option-${active}` : undefined}
          value={open ? query : (selected?.label ?? '')}
          placeholder={selected?.label ?? 'Search options'}
          onFocus={() => {
            setOpen(true);
            setQuery('');
          }}
          onClick={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onKeyDown={handleKey}
        />
      ) : (
        <button
          id={id}
          type="button"
          className="q-select-trigger"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-options`}
          aria-labelledby={`${id}-label`}
          onClick={() => setOpen(!open)}
          onKeyDown={handleKey}
        >
          {selected ? (
            <OptionLabel option={selected} display={display} />
          ) : (
            <span className="q-muted">Select an option</span>
          )}
          <span aria-hidden="true">⌄</span>
        </button>
      )}
      {!searchable && (
        <span id={`${id}-label`} className="q-sr-only">
          {label}
        </span>
      )}
      {open && (
        <div id={`${id}-options`} className="q-menu" role="listbox" aria-label={label}>
          {filtered.length === 0 && <div className="q-menu-empty">No matching options</div>}
          {filtered.map((option, index) => (
            <div
              key={option.value}
              id={`${id}-option-${index}`}
              role="option"
              aria-selected={option.value === value}
              className={`q-option ${active === index ? 'q-active' : ''}`}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(option)}
            >
              <OptionLabel option={option} display={display} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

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
    option.label.toLowerCase().includes(query.toLowerCase()),
  );
  function toggle(key: string) {
    onChange(value.includes(key) ? value.filter((item) => item !== key) : [...value, key]);
  }
  function handleKey(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      setFocused(false);
      setQuery('');
      setActive(-1);
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setFocused(true);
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
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setFocused(false);
          setQuery('');
          setActive(-1);
        }
      }}
    >
      <label htmlFor={id}>{label}</label>
      <div className="q-multi-control">
        {(focused ? selected : selected.slice(0, 3)).map((option) => (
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
        {!focused && selected.length > 3 && (
          <span className="q-chip q-count">+{selected.length - 3}</span>
        )}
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
        <div
          id={`${id}-options`}
          className="q-menu"
          role="listbox"
          aria-label={label}
          aria-multiselectable="true"
        >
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
      )}
    </div>
  );
}
