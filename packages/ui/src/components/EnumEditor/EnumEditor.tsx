import { useId, useState } from 'react';
import type { SelectOption } from '../Select/Select';
import { ChipColorSelect, ValueChip, type ChipColor } from '../ValueChip/ValueChip';
import './styles.scss';

export interface EnumEditorProps {
  options: SelectOption[];
  onAdd: (label: string, color?: ChipColor) => void;
  onRemove: (value: string) => void;
  colors?: Record<string, ChipColor>;
  onColorChange?: (value: string, color: ChipColor) => void;
}

export function EnumEditor({ options, onAdd, onRemove, colors, onColorChange }: EnumEditorProps) {
  const id = useId();
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [color, setColor] = useState<ChipColor>('neutral');
  function addOption() {
    const label = draft.trim();
    if (!label) return;
    if (options.some((option) => option.label.toLowerCase() === label.toLowerCase())) {
      setError('This value already exists.');
      return;
    }
    onAdd(label, onColorChange ? color : undefined);
    setDraft('');
    setColor('neutral');
    setError('');
  }
  return (
    <div className="q-enum">
      <div className={onColorChange ? 'q-enum-colored-options' : 'q-chips'}>
        {options.map((option) => (
          <div
            className={onColorChange ? 'q-enum-colored-option' : 'q-enum-option'}
            key={option.value}
          >
            {onColorChange ? (
              <>
                <ChipColorSelect
                  label={'Color for ' + option.label}
                  value={colors?.[option.value] ?? 'neutral'}
                  onChange={(next) => onColorChange(option.value, next)}
                />
                <ValueChip label={option.label} color={colors?.[option.value] ?? 'neutral'} />
              </>
            ) : (
              <span className="q-chip">
                <span className="q-chip-label">{option.label}</span>
              </span>
            )}
            <button
              type="button"
              className="q-enum-remove"
              aria-label={`Remove ${option.label}`}
              onClick={() => onRemove(option.value)}
            >
              ×
            </button>
          </div>
        ))}
      </div>
      <div className="q-field">
        <label htmlFor={id}>New option value</label>
        <div className="q-inline">
          {onColorChange && (
            <ChipColorSelect label="Color for new option" value={color} onChange={setColor} />
          )}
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
