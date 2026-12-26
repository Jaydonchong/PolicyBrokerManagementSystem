import type { DateFilterKey, MultiFilterKey, RecordFilterState } from './recordFilters';

const selectionKeys: MultiFilterKey[] = [
  'renewable',
  'insuranceClass',
  'supplierId',
  'companyId',
  'customerId',
  'status',
  'securedBy',
];
const dateKeys: DateFilterKey[] = [
  'issuingDate',
  'effectiveDate',
  'expiryDate',
  'createdDate',
  'securedDate',
  'cancellationDate',
  'paidDate',
  'activityDate',
];
const bounds = ['expiryBefore', 'expiryAfter', 'createdBefore'] as const;

export function scopedTableParams(params: URLSearchParams, prefix: string): URLSearchParams {
  if (!prefix) return new URLSearchParams(params);
  const scoped = new URLSearchParams();
  params.forEach((value, key) => {
    if (key.startsWith(prefix)) scoped.append(key.slice(prefix.length), value);
  });
  return scoped;
}

export function withScopedTableParams(
  params: URLSearchParams,
  prefix: string,
  scoped: URLSearchParams,
): URLSearchParams {
  if (!prefix) return new URLSearchParams(scoped);
  const next = new URLSearchParams(params);
  const keys = new Set<string>();
  next.forEach((_, key) => {
    if (key.startsWith(prefix)) keys.add(key);
  });
  keys.forEach((key) => next.delete(key));
  scoped.forEach((value, key) => next.append(prefix + key, value));
  return next;
}

function isISODate(value: string | null): value is string {
  return (
    !!value &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}

export function recordFiltersFromParams(params: URLSearchParams): RecordFilterState {
  const filters: RecordFilterState = { selections: {}, ranges: {} };
  for (const key of selectionKeys) {
    const values = params.getAll(key).filter(Boolean);
    if (values.length) filters.selections[key] = values;
  }
  for (const key of dateKeys) {
    const from = params.get(key + 'From');
    const to = params.get(key + 'To');
    if (isISODate(from) || isISODate(to)) {
      filters.ranges[key] = { from: isISODate(from) ? from : null, to: isISODate(to) ? to : null };
    }
  }
  for (const key of bounds) {
    const value = params.get(key);
    if (isISODate(value)) filters[key] = value;
  }
  const issued = params.get('issued');
  if (issued === 'true' || issued === 'false') filters.issued = issued === 'true';
  if (params.get('excludeRenewed') === 'true') filters.excludeRenewed = true;
  if (params.get('showDeleted') === 'true') filters.showDeleted = true;
  return filters;
}

export function recordFiltersToParams(
  filters: RecordFilterState,
  previous: URLSearchParams,
): URLSearchParams {
  const params = new URLSearchParams(previous);
  for (const key of selectionKeys) {
    params.delete(key);
    for (const value of filters.selections[key] ?? []) if (value) params.append(key, value);
  }
  for (const key of dateKeys) {
    params.delete(key + 'From');
    params.delete(key + 'To');
    const range = filters.ranges[key];
    if (range?.from) params.set(key + 'From', range.from);
    if (range?.to) params.set(key + 'To', range.to);
  }
  for (const key of bounds) {
    params.delete(key);
    if (filters[key]) params.set(key, filters[key]);
  }
  params.delete('issued');
  if (filters.issued !== undefined) params.set('issued', String(filters.issued));
  params.delete('excludeRenewed');
  if (filters.excludeRenewed) params.set('excludeRenewed', 'true');
  params.delete('showDeleted');
  if (filters.showDeleted) params.set('showDeleted', 'true');
  return params;
}
