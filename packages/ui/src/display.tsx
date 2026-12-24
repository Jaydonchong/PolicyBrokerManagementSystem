import { useId, useState, type ReactNode } from 'react';
import type { SelectOption } from './controls';

export interface TableColumn<T> {
  key: string;
  label: string;
  render: (row: T) => ReactNode;
  hideable?: boolean;
}
export interface TableListProps<T> {
  rows: T[];
  columns: TableColumn<T>[];
  rowKey: (row: T) => string;
  visibleKeys: string[];
  onVisibleKeysChange: (keys: string[]) => void;
  emptyMessage: string;
}

export function TableList<T>({
  rows,
  columns,
  rowKey,
  visibleKeys,
  onVisibleKeysChange,
  emptyMessage,
}: TableListProps<T>) {
  const [showColumns, setShowColumns] = useState(false);
  const visible = columns.filter(
    (column) => column.hideable === false || visibleKeys.includes(column.key),
  );
  function toggleColumn(key: string) {
    onVisibleKeysChange(
      visibleKeys.includes(key)
        ? visibleKeys.filter((item) => item !== key)
        : [...visibleKeys, key],
    );
  }
  return (
    <div className="q-surface">
      <div
        className="q-table-toolbar"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setShowColumns(false);
        }}
      >
        <span className="q-muted">
          {rows.length} {rows.length === 1 ? 'record' : 'records'}
        </span>
        <div className="q-column-picker">
          <button
            className="q-button"
            type="button"
            aria-expanded={showColumns}
            onClick={() => setShowColumns(!showColumns)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setShowColumns(false);
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
              <circle cx="12" cy="12" r="3" />
            </svg>{' '}
            Fields
          </button>
          {showColumns && (
            <div className="q-menu q-column-menu">
              <strong>Visible fields</strong>
              {columns.map((column) => (
                <label key={column.key}>
                  <input
                    type="checkbox"
                    checked={column.hideable === false || visibleKeys.includes(column.key)}
                    disabled={column.hideable === false}
                    onChange={() => toggleColumn(column.key)}
                  />
                  {column.label}
                </label>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="q-table-scroll">
        <table className="q-table">
          <thead>
            <tr>
              {visible.map((column) => (
                <th scope="col" key={column.key}>
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={rowKey(row)}>
                {visible.map((column) => (
                  <td key={column.key}>{column.render(row)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && <div className="q-empty">{emptyMessage}</div>}
    </div>
  );
}

export interface SubmissionFormProps<T> {
  title: string;
  values: T;
  errors: Partial<Record<keyof T, string>>;
  onChange: (values: T) => void;
  onSubmit: (values: T) => void;
  onCancel: () => void;
  children: ReactNode;
}

export function SubmissionForm<T>({
  title,
  values,
  errors,
  onSubmit,
  onCancel,
  children,
}: SubmissionFormProps<T>) {
  const hasErrors = Object.values(errors).some(Boolean);
  return (
    <form
      className="q-surface q-form"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(values);
      }}
    >
      <h2>{title}</h2>
      {children}
      {hasErrors && (
        <div className="q-error" role="alert">
          Check the highlighted fields before saving.
        </div>
      )}
      <div className="q-form-actions">
        <button className="q-button" type="button" onClick={onCancel}>
          Cancel
        </button>
        <button className="q-button q-primary" type="submit">
          Save
        </button>
      </div>
    </form>
  );
}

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

export interface StatusBadgeProps {
  label: string;
  tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
}
export function StatusBadge({ label, tone }: StatusBadgeProps) {
  return <span className={`q-status q-status-${tone}`}>{label}</span>;
}

export interface DocumentItem {
  id: string;
  name: string;
  kind: string;
  sizeBytes: number;
  addedAt: string;
}
export interface DocumentListProps {
  documents: DocumentItem[];
  onAdd: (files: File[]) => void;
  onOpen: (id: string) => void;
  onRemove: (id: string) => void;
}
function formatSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}
export function DocumentList({ documents, onAdd, onOpen, onRemove }: DocumentListProps) {
  const id = useId();
  return (
    <div className="q-document-list">
      {documents.length === 0 && <div className="q-empty">No documents added.</div>}
      {documents.map((document) => (
        <div className="q-document" key={document.id}>
          <span className="q-file-icon" aria-hidden="true">
            FILE
          </span>
          <div className="q-document-copy">
            <strong>{document.name}</strong>
            <small>
              {document.kind} · {formatSize(document.sizeBytes)} · Added {document.addedAt}
            </small>
          </div>
          <div className="q-document-actions">
            <button className="q-link-button" type="button" onClick={() => onOpen(document.id)}>
              Open
            </button>
            <button className="q-link-button" type="button" onClick={() => onRemove(document.id)}>
              Remove
            </button>
          </div>
        </div>
      ))}
      <label className="q-upload" htmlFor={id}>
        + Add document
      </label>
      <input
        className="q-sr-only"
        type="file"
        id={id}
        multiple
        onChange={(event) => {
          onAdd(Array.from(event.target.files ?? []));
          event.target.value = '';
        }}
      />
    </div>
  );
}

export interface KpiCardProps {
  label: string;
  value: number | string;
  detail?: string;
}
export function KpiCard({ label, value, detail }: KpiCardProps) {
  return (
    <div className="q-surface q-kpi">
      <span>{label}</span>
      <strong>{value}</strong>
      {detail && <small>{detail}</small>}
    </div>
  );
}

export interface ChartPoint {
  label: string;
  value: number;
}
export interface AnalyticsChartProps {
  title: string;
  kind: 'line' | 'bar';
  points: ChartPoint[];
}
export function AnalyticsChart({ title, kind, points }: AnalyticsChartProps) {
  const id = useId();
  const max = Math.max(1, ...points.map((point) => point.value));
  const width = 480;
  const height = 200;
  const left = 32;
  const right = 12;
  const top = 12;
  const bottom = 35;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const x = (index: number) => left + (plotWidth * (index + 0.5)) / Math.max(1, points.length);
  const y = (value: number) => top + plotHeight * (1 - value / max);
  return (
    <section className="q-surface q-chart" aria-labelledby={id}>
      <h3 id={id}>{title}</h3>
      {points.length ? (
        <svg
          className="q-chart-svg"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`${title}, ${kind} chart. Values are available in the data table.`}
        >
          {[0, 0.5, 1].map((fraction) => (
            <g key={fraction}>
              <line
                x1={left}
                x2={width - right}
                y1={y(max * fraction)}
                y2={y(max * fraction)}
                className="q-gridline"
              />
              <text x={left - 5} y={y(max * fraction) + 3} textAnchor="end">
                {Number((max * fraction).toFixed(1))}
              </text>
            </g>
          ))}
          {kind === 'line' && (
            <polyline
              points={points.map((point, index) => `${x(index)},${y(point.value)}`).join(' ')}
              className="q-chart-line"
            />
          )}
          {points.map((point, index) => (
            <g key={`${point.label}-${index}`}>
              {kind === 'bar' ? (
                <rect
                  className="q-chart-mark"
                  x={x(index) - (plotWidth / Math.max(1, points.length)) * 0.3}
                  y={y(point.value)}
                  width={(plotWidth / Math.max(1, points.length)) * 0.6}
                  height={Math.max(0, y(0) - y(point.value))}
                  rx="2"
                />
              ) : (
                <circle className="q-chart-mark" cx={x(index)} cy={y(point.value)} r="3" />
              )}
              {(points.length <= 8 || index % Math.ceil(points.length / 8) === 0) && (
                <text x={x(index)} y={height - 12} textAnchor="middle">
                  {point.label}
                </text>
              )}
            </g>
          ))}
        </svg>
      ) : (
        <div className="q-empty">No data available.</div>
      )}
      <details className="q-chart-data">
        <summary>View data</summary>
        <table className="q-table">
          <thead>
            <tr>
              <th scope="col">Period</th>
              <th scope="col">Value</th>
            </tr>
          </thead>
          <tbody>
            {points.map((point, index) => (
              <tr key={index}>
                <td>{point.label}</td>
                <td>{point.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
