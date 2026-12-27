import { useRef, useState } from 'react';
import './styles.scss';

export interface StringListInputProps {
  label: string;
  itemLabel: string;
  value: string[];
  maxItems: number;
  disabled?: boolean;
  onChange: (value: string[]) => void;
}

export function StringListInput({
  label,
  itemLabel,
  value,
  maxItems,
  disabled = false,
  onChange,
}: StringListInputProps) {
  const [draft, setDraft] = useState('');
  const [selected, setSelected] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLSelectElement>(null);
  const isFull = value.length >= maxItems;
  const selectedIndex = selected === '' ? -1 : Number(selected);

  function addItem() {
    const next = draft.trim();
    if (!next || isFull) return;
    onChange([...value, next]);
    setDraft('');
    setSelected('');
    if (value.length + 1 >= maxItems) list.current?.focus();
    else input.current?.focus();
  }

  function removeItem() {
    if (selectedIndex < 0 || selectedIndex >= value.length) return;
    onChange(value.filter((_, index) => index !== selectedIndex));
    setSelected('');
    if (value.length === 1) requestAnimationFrame(() => input.current?.focus());
    else list.current?.focus();
  }

  function clearItems() {
    onChange([]);
    setSelected('');
    setDraft('');
    requestAnimationFrame(() => input.current?.focus());
  }

  return (
    <fieldset className="q-string-list">
      <legend>{label}</legend>
      <div className="q-string-list-body">
        <div className="q-string-list-values">
          <select
            ref={list}
            size={5}
            aria-label={label}
            disabled={disabled || !value.length}
            value={selected}
            onChange={(event) => setSelected(event.target.value)}
          >
            <option value="" hidden={Boolean(value.length)} disabled>
              {value.length ? '' : `No ${label} added`}
            </option>
            {value.map((item, index) => (
              <option key={index} value={index} title={item}>
                {item}
              </option>
            ))}
          </select>
          <div className="q-string-list-actions">
            <button
              className="q-button"
              type="button"
              disabled={disabled || !value.length}
              onClick={clearItems}
            >
              Clear
            </button>
            <button
              className="q-button"
              type="button"
              aria-label={`Remove selected ${itemLabel}`}
              disabled={disabled || selectedIndex < 0 || selectedIndex >= value.length}
              onClick={removeItem}
            >
              −
            </button>
          </div>
        </div>
        <div className="q-string-list-entry">
          <input
            ref={input}
            className="q-control"
            aria-label={`New ${itemLabel}`}
            placeholder={itemLabel}
            value={draft}
            disabled={disabled || isFull}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                addItem();
              }
            }}
          />
          <span className="q-muted">
            Max {maxItems} {label}
          </span>
          <button
            className="q-button q-primary"
            type="button"
            aria-label={`Add ${itemLabel}`}
            disabled={disabled || isFull || !draft.trim()}
            onClick={addItem}
          >
            +
          </button>
        </div>
      </div>
    </fieldset>
  );
}
