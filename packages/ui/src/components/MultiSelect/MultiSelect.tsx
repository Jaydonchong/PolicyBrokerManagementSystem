import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import type { SelectOption } from '../Select/Select';
import './styles.scss';

export interface MultiSelectProps {
  label: string;
  options: SelectOption[];
  value: string[];
  onChange: (values: string[]) => void;
  searchable?: boolean;
  renderOption?: (option: SelectOption) => ReactNode;
}

export function MultiSelect({
  label,
  options,
  value,
  onChange,
  searchable = true,
  renderOption,
}: MultiSelectProps) {
  const id = useId();
  const picker = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(-1);
  const close = useCallback(() => {
    setFocused(false);
    setQuery('');
    setActive(-1);
  }, []);
  useEffect(() => {
    if (!focused) return;
    function handlePointerDown(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const input = picker.current?.querySelector<HTMLElement>('[role="combobox"]');
      if (input?.contains(target)) return;
      const menuAction = target.closest('[role="option"], .q-multi-actions button');
      if (menuAction && picker.current?.contains(menuAction)) return;
      input?.blur();
      close();
    }
    document.addEventListener('pointerdown', handlePointerDown, true);
    return () => document.removeEventListener('pointerdown', handlePointerDown, true);
  }, [focused, close]);
  const selected = value
    .map((key) => options.find((option) => option.value === key))
    .filter((option): option is SelectOption => Boolean(option));
  const search = query.trim().toLowerCase();
  const filtered = options.filter((option) =>
    [option.label, option.description].some((text) => text?.toLowerCase().includes(search)),
  );
  function toggle(key: string) {
    onChange(value.includes(key) ? value.filter((item) => item !== key) : [...value, key]);
  }
  function handleKey(event: KeyboardEvent) {
    if (event.altKey && event.shiftKey) {
      const key = event.key.toLowerCase();
      if (key === 'a' || key === 'c') {
        event.preventDefault();
        onChange(key === 'a' ? options.map((option) => option.value) : []);
      }
    }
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
      ref={picker}
      className="q-field q-picker"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && focused) {
          event.stopPropagation();
          event.currentTarget.querySelector<HTMLElement>('[role="combobox"]')?.focus();
          close();
        }
      }}
    >
      <label htmlFor={id}>{label}</label>
      <div className="q-control q-multi-control">
        {selected.slice(0, 3).map((option) => (
          <span className={renderOption ? 'q-multi-value' : 'q-chip'} key={option.value}>
            {renderOption ? (
              renderOption(option)
            ) : (
              <span className="q-chip-label">{option.label}</span>
            )}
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
            aria-keyshortcuts="Alt+Shift+A Alt+Shift+C"
            aria-description="Select all with Alt+Shift+A or clear all with Alt+Shift+C."
            aria-activedescendant={focused && active >= 0 ? `${id}-option-${active}` : undefined}
            value={query}
            placeholder={selected.length ? '' : 'Select options'}
            onFocus={() => setFocused(true)}
            onBlur={close}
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
            aria-keyshortcuts="Alt+Shift+A Alt+Shift+C"
            aria-description="Select all with Alt+Shift+A or clear all with Alt+Shift+C."
            onKeyDown={handleKey}
            onFocus={() => setFocused(true)}
            onBlur={close}
            onClick={() => setFocused(true)}
          >
            ⌄
          </button>
        )}
      </div>
      {focused && (
        <div className="q-menu">
          <div className="q-multi-actions" onMouseDown={(event) => event.preventDefault()}>
            <button
              type="button"
              className="q-link-button"
              tabIndex={-1}
              title="Select all (Alt+Shift+A)"
              onClick={() => onChange(options.map((option) => option.value))}
            >
              Select all
            </button>
            <button
              type="button"
              className="q-link-button"
              tabIndex={-1}
              title="Clear all (Alt+Shift+C)"
              onClick={() => onChange([])}
            >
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
                {renderOption ? renderOption(option) : option.label}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
