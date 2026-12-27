import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import './styles.scss';

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  details?: { id: string; referenceId?: string; showId?: boolean };
  alwaysVisible?: boolean;
}

export interface SelectProps {
  label: string;
  options: SelectOption[];
  value: string | null;
  onChange: (value: string | null) => void;
  searchable?: boolean;
  display?: 'text' | 'chip' | 'user';
  autoFocus?: boolean;
  linked?: boolean;
  disabled?: boolean;
  renderOption?: (option: SelectOption) => ReactNode;
}

function OptionLabel({
  option,
  display,
}: {
  option: SelectOption;
  display: SelectProps['display'];
}) {
  if (option.details)
    return (
      <span className="q-user-label">
        <strong>{option.label}</strong>
        {option.details.showId !== false && (
          <small className="q-resource-id">{option.details.id}</small>
        )}
        {option.details.referenceId && <small>{option.details.referenceId}</small>}
        {option.description && <small>{option.description}</small>}
      </span>
    );
  if (display === 'chip')
    return (
      <span className="q-chip">
        <span className="q-chip-label">{option.label}</span>
      </span>
    );
  if (display === 'user')
    return (
      <span className="q-user-label">
        <strong>{option.label}</strong>
        <small>{option.description}</small>
      </span>
    );
  return <span>{option.label}</span>;
}

function optionText(option: SelectOption): string {
  if (!option.details) return option.label;
  const id = option.details.showId === false ? undefined : option.details.id;
  return [option.label, id, option.details.referenceId, option.description]
    .filter(Boolean)
    .join(' · ');
}

export function Select({
  label,
  options,
  value,
  onChange,
  searchable = false,
  display = 'text',
  autoFocus = false,
  linked = false,
  disabled = false,
  renderOption,
}: SelectProps) {
  const id = useId();
  const pickerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(-1);
  const selected = options.find((option) => option.value === value);
  const search = query.trim().toLowerCase();
  const filtered = options.filter(
    (option) =>
      option.alwaysVisible ||
      [option.label, option.details?.id, option.details?.referenceId, option.description].some(
        (field) => field?.toLowerCase().includes(search),
      ),
  );
  useLayoutEffect(() => {
    const menu = menuRef.current;
    const control = pickerRef.current?.querySelector('.q-search-select, .q-select-trigger');
    if (!open || !menu || !control) return;

    const hasPopover = typeof menu.showPopover === 'function';
    if (hasPopover) menu.showPopover();

    function positionMenu() {
      if (!menu || !control) return;
      const bounds = control.getBoundingClientRect();
      const gap = 5;
      const inset = 8;
      const below = Math.max(0, window.innerHeight - bounds.bottom - gap - inset);
      const above = Math.max(0, bounds.top - gap - inset);
      menu.style.width = `${bounds.width}px`;
      const contentHeight = Math.min(menu.scrollHeight, 280);
      const placeAbove = below < contentHeight && above > below;
      const available = Math.min(280, placeAbove ? above : below);
      const height = Math.min(contentHeight, available);
      menu.style.maxHeight = `${available}px`;
      menu.style.left = `${Math.max(inset, Math.min(bounds.left, window.innerWidth - bounds.width - inset))}px`;
      menu.style.top = `${placeAbove ? bounds.top - gap - height : bounds.bottom + gap}px`;
    }

    positionMenu();
    window.addEventListener('resize', positionMenu);
    window.addEventListener('scroll', positionMenu, true);
    return () => {
      window.removeEventListener('resize', positionMenu);
      window.removeEventListener('scroll', positionMenu, true);
      if (hasPopover && menu.isConnected) menu.hidePopover();
    };
  }, [open, filtered.length]);
  function choose(option: SelectOption) {
    onChange(option.value);
    setOpen(false);
    setQuery('');
    setActive(-1);
  }
  function handleKey(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      if (open) event.preventDefault();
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
      ref={pickerRef}
      className={renderOption ? 'q-field q-picker q-picker-custom' : 'q-field q-picker'}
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
        <div
          className={`q-search-select${!renderOption && (linked || options.some((option) => option.details)) ? ' q-linked-select' : ''}${!renderOption && options.some((option) => option.details?.referenceId && option.description) ? ' q-linked-select-with-description' : ''}`}
        >
          <input
            id={id}
            autoFocus={autoFocus}
            disabled={disabled}
            role="combobox"
            className={
              selected && (selected.details || renderOption) && !open
                ? 'q-search-select-rendered'
                : undefined
            }
            aria-expanded={open}
            aria-controls={`${id}-options`}
            aria-autocomplete="list"
            aria-activedescendant={open && active >= 0 ? `${id}-option-${active}` : undefined}
            value={
              open ? query : selected ? (renderOption ? selected.label : optionText(selected)) : ''
            }
            placeholder={
              open ? 'Search options' : selected ? optionText(selected) : 'Search options'
            }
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
          {selected && (selected.details || renderOption) && !open && (
            <span className="q-search-select-value" aria-hidden="true">
              {renderOption ? (
                renderOption(selected)
              ) : (
                <>
                  <strong>{selected.label}</strong>
                  {selected.details?.showId !== false && selected.details && (
                    <small className="q-resource-id">{selected.details.id}</small>
                  )}
                  {selected.details?.referenceId && <small>{selected.details.referenceId}</small>}
                  {selected.description && <small>{selected.description}</small>}
                </>
              )}
            </span>
          )}
        </div>
      ) : (
        <button
          id={id}
          type="button"
          disabled={disabled}
          className="q-control q-select-trigger"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-options`}
          aria-labelledby={`${id}-label`}
          onClick={() => setOpen(!open)}
          onKeyDown={handleKey}
        >
          {selected ? (
            renderOption ? (
              renderOption(selected)
            ) : (
              <OptionLabel option={selected} display={display} />
            )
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
        <div
          ref={menuRef}
          id={`${id}-options`}
          className="q-menu q-select-menu"
          popover="manual"
          role="listbox"
          aria-label={label}
        >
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
              {renderOption ? (
                renderOption(option)
              ) : (
                <OptionLabel option={option} display={display} />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
