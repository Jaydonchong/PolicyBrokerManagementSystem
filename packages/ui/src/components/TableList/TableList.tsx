import {
  Fragment,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { Dialog } from '../Dialog/Dialog';
import { ColumnPicker } from './ColumnPicker';
import { orderedColumns, type TableColumnLayout } from './columnLayout';
export type { TableColumnLayout } from './columnLayout';
import { TextFilter } from '../TextFilter/TextFilter';
import './styles.scss';

export interface TableColumn<T> {
  key: string;
  label: string;
  ariaLabel?: string;
  render: (row: T) => ReactNode;
  hideable?: boolean;
  align?: 'left' | 'center' | 'right';
  tone?: 'warning' | 'success' | 'danger';
  sortValue?: (row: T) => string | number | null | undefined;
  minWidth?: string;
  fixedWidth?: string;
}

export interface TableListProps<T> {
  rows: T[];
  columns: TableColumn<T>[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  rowDetails?: { heading: string; label: (row: T) => string; render: (row: T) => ReactNode };
  visibleKeys: string[];
  columnOrder?: string[];
  defaultVisibleKeys?: string[];
  onColumnLayoutChange?: (layout: TableColumnLayout) => boolean | void;
  onVisibleKeysChange: (keys: string[]) => void;
  emptyMessage: string;
  filters?: { count: number; content: ReactNode };
  searchFields?: ((row: T) => string | number | null | undefined)[];
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  stickyHeader?: boolean;
  showColumnPicker?: boolean;
  surface?: boolean;
  showToolbar?: boolean;
}

type SortDirection = 'descending' | 'ascending';

const phoneQuery = '(max-width: 560px)';

function subscribeToPhoneViewport(notify: () => void) {
  if (typeof window.matchMedia !== 'function') return () => {};
  const media = window.matchMedia(phoneQuery);
  media.addEventListener('change', notify);
  return () => media.removeEventListener('change', notify);
}

function isPhoneViewport() {
  return typeof window.matchMedia === 'function' && window.matchMedia(phoneQuery).matches;
}

function serverPhoneViewport() {
  return false;
}

export function TableList<T>({
  rows,
  columns,
  rowKey,
  onRowClick,
  rowDetails,
  visibleKeys,
  columnOrder,
  defaultVisibleKeys,
  onColumnLayoutChange,
  onVisibleKeysChange,
  emptyMessage,
  filters,
  searchFields,
  searchValue,
  onSearchChange,
  stickyHeader = false,
  showColumnPicker = true,
  surface = true,
  showToolbar = true,
}: TableListProps<T>) {
  const filterPanelId = useId();
  const columnPanelId = useId();
  const [initialVisibleKeys] = useState(visibleKeys);
  const [localOrder, setLocalOrder] = useState<string[] | undefined>();
  const detailsId = useId();
  const phone = useSyncExternalStore(
    subscribeToPhoneViewport,
    isPhoneViewport,
    serverPhoneViewport,
  );
  const filterButton = useRef<HTMLButtonElement>(null);
  const columnButton = useRef<HTMLButtonElement>(null);
  const filterPanel = useRef<HTMLDivElement>(null);
  const [showColumns, setShowColumns] = useState(false);
  const [expandedRows, setExpandedRows] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [localQuery, setLocalQuery] = useState('');
  const query = searchValue ?? localQuery;
  const setQuery = onSearchChange ?? setLocalQuery;
  const [sort, setSort] = useState<{ key: string; direction: SortDirection } | null>(null);
  useEffect(() => {
    if (!showFilters || phone) return;
    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (filterPanel.current?.contains(target) || filterButton.current?.contains(target)) return;
      setShowFilters(false);
    }
    document.addEventListener('pointerdown', handlePointerDown, true);
    return () => document.removeEventListener('pointerdown', handlePointerDown, true);
  }, [showFilters, phone]);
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
  const ordered = orderedColumns(columns, columnOrder ?? localOrder);
  const visible = ordered.filter(
    (column) => column.hideable === false || visibleKeys.includes(column.key),
  );
  function saveLayout(layout: TableColumnLayout) {
    if (onColumnLayoutChange) {
      if (onColumnLayoutChange(layout) === false) return false;
    } else {
      setLocalOrder(layout.order);
      onVisibleKeysChange(layout.visibleKeys);
    }
    if (sort && !layout.visibleKeys.includes(sort.key)) setSort(null);
    setShowColumns(false);
    return true;
  }
  const hasFixedColumns = visible.some((column) => column.fixedWidth);
  const flexibleColumn = visible.find((column) => !column.fixedWidth);
  const tableMinWidth = hasFixedColumns
    ? `calc(${rowDetails ? '2.75rem + ' : ''}${visible.map((column) => column.fixedWidth ?? column.minWidth ?? '8rem').join(' + ')})`
    : undefined;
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
  function toggleRow(key: string) {
    setExpandedRows((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key],
    );
  }
  return (
    <div className={surface ? 'q-surface q-table-list' : 'q-table-list'}>
      {showToolbar && (
        <div
          className="q-table-toolbar"
          onBlur={(event) => {
            if (phone) return;
            if (
              !event.currentTarget.contains(event.relatedTarget) &&
              (event.relatedTarget || !showFilters)
            ) {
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
                aria-haspopup={phone ? 'dialog' : undefined}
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
            {filters && showFilters && !phone && (
              <div
                ref={filterPanel}
                id={filterPanelId}
                className="q-table-filter-panel"
                role="group"
                aria-label="Filters"
              >
                {filters.content}
              </div>
            )}
            {showColumnPicker && (
              <div className="q-column-picker">
                <button
                  ref={columnButton}
                  className="q-button q-table-action-button q-column-trigger"
                  type="button"
                  aria-label="Columns"
                  title="Columns"
                  aria-expanded={showColumns}
                  aria-haspopup="dialog"
                  aria-controls={showColumns ? columnPanelId : undefined}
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
              </div>
            )}
          </div>
        </div>
      )}
      {phone && filters && (
        <Dialog open={showFilters} onOpenChange={setShowFilters} title="Filters" variant="action">
          <div id={filterPanelId} className="q-table-drawer-filters">
            {filters.content}
          </div>
        </Dialog>
      )}
      {showColumns && showColumnPicker && (
        <ColumnPicker
          id={columnPanelId}
          columns={ordered}
          visibleKeys={visibleKeys}
          defaultOrder={columns.map((column) => column.key)}
          defaultVisibleKeys={defaultVisibleKeys ?? initialVisibleKeys}
          phone={phone}
          trigger={columnButton}
          onClose={() => setShowColumns(false)}
          onSave={saveLayout}
        />
      )}
      <div
        className={stickyHeader ? 'q-table-scroll q-table-sticky' : 'q-table-scroll'}
        role="region"
        aria-label="Scrollable data table"
        tabIndex={0}
      >
        <table
          className={hasFixedColumns ? 'q-table q-table-fixed' : 'q-table'}
          style={
            hasFixedColumns
              ? { minWidth: tableMinWidth, ...(!flexibleColumn && { width: tableMinWidth }) }
              : undefined
          }
        >
          {hasFixedColumns && (
            <colgroup>
              {rowDetails && <col style={{ width: '2.75rem' }} />}
              {visible.map((column) => (
                <col
                  key={column.key}
                  style={{
                    width:
                      column.fixedWidth ??
                      (column === flexibleColumn ? undefined : (column.minWidth ?? '8rem')),
                  }}
                />
              ))}
            </colgroup>
          )}
          <thead>
            <tr>
              {rowDetails && (
                <th
                  scope="col"
                  className="q-table-detail-toggle-cell"
                  aria-label={rowDetails.heading}
                />
              )}
              {visible.map((column) => (
                <th
                  scope="col"
                  key={column.key}
                  aria-label={column.ariaLabel}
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
            {sortedRows.map((row) => {
              const key = rowKey(row);
              const isExpanded = expandedRows.includes(key);
              const detailId = `${detailsId}-${encodeURIComponent(key)}`;
              return (
                <Fragment key={key}>
                  <tr
                    className={onRowClick ? 'q-table-clickable-row' : undefined}
                    onClick={
                      onRowClick
                        ? (event) => {
                            const target = event.target;
                            if (!(target instanceof Element)) return;
                            if (
                              target.closest(
                                'a, button, input, select, textarea, label, dialog, [popover]',
                              )
                            ) {
                              return;
                            }
                            onRowClick(row);
                          }
                        : undefined
                    }
                  >
                    {rowDetails && (
                      <td className="q-table-detail-toggle-cell">
                        <button
                          type="button"
                          className="q-link-button q-table-detail-toggle"
                          aria-label={`${isExpanded ? 'Hide' : 'Show'} ${rowDetails.label(row)}`}
                          aria-expanded={isExpanded}
                          aria-controls={detailId}
                          onClick={() => toggleRow(key)}
                        >
                          <svg
                            className="q-table-detail-caret"
                            viewBox="64 64 384 384"
                            aria-hidden="true"
                          >
                            <path
                              d="m128 192 128 128 128-128"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="42"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>
                      </td>
                    )}
                    {visible.map((column) => (
                      <td
                        key={column.key}
                        data-tone={column.tone}
                        style={{ textAlign: column.align }}
                      >
                        {column.render(row)}
                      </td>
                    ))}
                  </tr>
                  {rowDetails && (
                    <tr id={detailId} hidden={!isExpanded}>
                      <td colSpan={visible.length + 1}>{isExpanded && rowDetails.render(row)}</td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      {!matchingRows.length && <div className="q-empty">{emptyMessage}</div>}
    </div>
  );
}
