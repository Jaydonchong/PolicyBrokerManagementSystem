import { useId, useRef, useState, type ReactNode } from 'react';
import { TextFilter } from '../TextFilter/TextFilter';
import './styles.scss';

export interface TableColumn<T> {
  key: string;
  label: string;
  render: (row: T) => ReactNode;
  hideable?: boolean;
  align?: 'left' | 'center' | 'right';
  tone?: 'warning' | 'success' | 'danger';
  sortValue?: (row: T) => string | number | null | undefined;
  minWidth?: string;
}

export interface TableListProps<T> {
  rows: T[];
  columns: TableColumn<T>[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  visibleKeys: string[];
  onVisibleKeysChange: (keys: string[]) => void;
  emptyMessage: string;
  filters?: { count: number; content: ReactNode };
  searchFields?: ((row: T) => string | number | null | undefined)[];
  stickyHeader?: boolean;
}

type SortDirection = 'descending' | 'ascending';

export function TableList<T>({
  rows,
  columns,
  rowKey,
  onRowClick,
  visibleKeys,
  onVisibleKeysChange,
  emptyMessage,
  filters,
  searchFields,
  stickyHeader = false,
}: TableListProps<T>) {
  const filterPanelId = useId();
  const filterButton = useRef<HTMLButtonElement>(null);
  const [showColumns, setShowColumns] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<{ key: string; direction: SortDirection } | null>(null);
  const search = query.trim().toLowerCase();
  const matchingRows =
    search && searchFields?.length
      ? rows.filter((row) =>
          searchFields.some((field) =>
            String(field(row) ?? '')
              .toLowerCase()
              .includes(search),
          ),
        )
      : rows;
  const visible = columns.filter(
    (column) => column.hideable === false || visibleKeys.includes(column.key),
  );
  const sortValue = columns.find((column) => column.key === sort?.key)?.sortValue;
  const sortedRows =
    sort && sortValue
      ? [...matchingRows].sort((first, second) => {
          const a = sortValue(first);
          const b = sortValue(second);
          if (a == null || a === '') return b == null || b === '' ? 0 : 1;
          if (b == null || b === '') return -1;
          const comparison =
            typeof a === 'number' && typeof b === 'number'
              ? a - b
              : String(a).localeCompare(String(b), undefined, {
                  numeric: true,
                  sensitivity: 'base',
                });
          return sort.direction === 'descending' ? -comparison : comparison;
        })
      : matchingRows;
  function toggleSort(key: string) {
    setSort((current) => {
      if (current?.key !== key) return { key, direction: 'descending' };
      if (current.direction === 'descending') return { key, direction: 'ascending' };
      return null;
    });
  }
  function toggleColumn(key: string) {
    if (sort?.key === key && visibleKeys.includes(key)) setSort(null);
    onVisibleKeysChange(
      visibleKeys.includes(key)
        ? visibleKeys.filter((item) => item !== key)
        : [...visibleKeys, key],
    );
  }
  return (
    <div className="q-surface q-table-list">
      <div
        className="q-table-toolbar"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setShowColumns(false);
            setShowFilters(false);
          }
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && showFilters) {
            setShowFilters(false);
            filterButton.current?.focus();
          }
        }}
      >
        <span className="q-muted">
          {matchingRows.length} {matchingRows.length === 1 ? 'record' : 'records'}
        </span>
        <div className="q-table-actions">
          {!!searchFields?.length && (
            <div
              className="q-table-search"
              onFocus={() => {
                setShowFilters(false);
                setShowColumns(false);
              }}
            >
              <TextFilter label="Records" value={query} onChange={setQuery} hideLabel />
            </div>
          )}
          {filters && (
            <button
              ref={filterButton}
              className={`q-button q-table-action-button q-filter-trigger ${filters.count > 0 ? 'q-filter-active' : ''}`}
              type="button"
              aria-label={filters.count ? `Filters, ${filters.count} applied` : 'Filters'}
              title="Filters"
              aria-expanded={showFilters}
              aria-controls={filterPanelId}
              onClick={() => {
                setShowFilters(!showFilters);
                setShowColumns(false);
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 5h18l-7 8v6l-4 2v-8L3 5Z" />
              </svg>
              {filters.count > 0 && <span className="q-filter-count">{filters.count}</span>}
            </button>
          )}
          {filters && showFilters && (
            <div
              id={filterPanelId}
              className="q-table-filter-panel"
              role="group"
              aria-label="Filters"
            >
              {filters.content}
            </div>
          )}
          <div className="q-column-picker">
            <button
              className="q-button q-table-action-button"
              type="button"
              aria-label="Visible fields"
              title="Visible fields"
              aria-expanded={showColumns}
              onClick={() => {
                setShowColumns(!showColumns);
                setShowFilters(false);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') setShowColumns(false);
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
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
      </div>
      <div className={stickyHeader ? 'q-table-scroll q-table-sticky' : 'q-table-scroll'}>
        <table className="q-table">
          <thead>
            <tr>
              {visible.map((column) => (
                <th
                  scope="col"
                  key={column.key}
                  data-tone={column.tone}
                  aria-sort={
                    column.sortValue
                      ? sort?.key === column.key
                        ? sort.direction
                        : 'none'
                      : undefined
                  }
                  style={{ textAlign: column.align, minWidth: column.minWidth }}
                >
                  {column.sortValue ? (
                    <button
                      type="button"
                      className="q-table-sort"
                      onClick={() => toggleSort(column.key)}
                    >
                      {column.label}
                      {sort?.key === column.key && (
                        <span aria-hidden="true">
                          {sort.direction === 'descending' ? '↓' : '↑'}
                        </span>
                      )}
                    </button>
                  ) : (
                    column.label
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sortedRows.map((row) => (
              <tr
                key={rowKey(row)}
                className={onRowClick ? 'q-table-clickable-row' : undefined}
                onClick={
                  onRowClick
                    ? (event) => {
                        const target = event.target;
                        if (!(target instanceof Element)) return;
                        if (
                          target.closest('a, button, input, select, textarea, label, [popover]')
                        ) {
                          return;
                        }
                        onRowClick(row);
                      }
                    : undefined
                }
              >
                {visible.map((column) => (
                  <td key={column.key} data-tone={column.tone} style={{ textAlign: column.align }}>
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!matchingRows.length && <div className="q-empty">{emptyMessage}</div>}
    </div>
  );
}
