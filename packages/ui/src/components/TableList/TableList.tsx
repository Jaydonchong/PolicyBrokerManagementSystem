import { useState, type ReactNode } from 'react';
import './styles.scss';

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
