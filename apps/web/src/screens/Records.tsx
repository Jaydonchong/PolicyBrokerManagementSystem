import { DateRangePicker, MultiSelect, Select, StatusBadge, type TableColumn } from '@qbe/ui';
import { useState, type Dispatch, type SetStateAction } from 'react';
import { useInRouterContext, useSearchParams } from 'react-router-dom';
import { fieldsByKind } from '../data/fields';
import { policyCreationLookback } from '../data/policyDashboard';
import {
  DIRECTORY_REFERENCE_FIXED_WIDTH,
  DIRECTORY_REFERENCE_MIN_WIDTH,
  isDirectoryKind,
} from '../data/directoryReferences';
import {
  defaultOptionValues,
  type InsuranceClassColors,
  type OptionValues,
} from '../data/optionValues';
import {
  matchesRecordFilters,
  recordFilterOptions,
  recordFiltersByKind,
  type DateFilterKey,
  type RecordFilterState,
} from '../data/recordFilters';
import {
  recordFiltersFromParams,
  recordFiltersToParams,
  scopedTableParams,
  withScopedTableParams,
} from '../data/recordFilterParams';
import { ResourceTable } from './ResourceTable';
import { LinkedResource } from './LinkedResource';
import { InsuranceClassChip } from './InsuranceClassChip';
import { selectionOptionRenderer } from './SelectionChip';
import { PolicyRenewalIndicator } from './PolicyRenewalIndicator';
import { RecordActions } from './RecordActions';
import { RecordLink } from './RecordLink';
import { SecureQuoteDialog } from './SecureQuoteDialog';
import './Records.css';
import {
  DEMO_DATE,
  DELETED_STATUS,
  entityLabels,
  formatDate,
  invoicePaidAmount,
  policyRenewalStatus,
  recordStatus,
  statusTone,
  type EntityKind,
  type InsuranceRecord,
} from '../data/model';

interface RecordsProps {
  headingLevel?: 'h2' | 'h3';
  kind: EntityKind;
  records: InsuranceRecord[];
  optionValues?: OptionValues;
  insuranceClassColors?: InsuranceClassColors;
  customerId?: string;
  onNew?: () => void;
  onView: (record: InsuranceRecord) => void;
  onCreateInvoice?: (record: InsuranceRecord) => void;
  onCreatePayment?: (record: InsuranceRecord) => void;
  onSecure?: (record: InsuranceRecord) => boolean;
}

type FilterSetter = Dispatch<SetStateAction<RecordFilterState>>;

const policyColumnOrder = [
  'name',
  'issuingDate',
  'effectiveDate',
  'expiry',
  'companyId',
  'supplierId',
  'customerId',
  'class',
  'renewable',
];

const dateFilterLabels: Record<DateFilterKey, string> = {
  issuingDate: 'Issuing date',
  effectiveDate: 'Effective date',
  expiryDate: 'Expiry date',
  createdDate: 'Created date',
  securedDate: 'Secured date',
  cancellationDate: 'Cancellation date',
  paidDate: 'Paid date',
  activityDate: 'Activity date',
};

export function Records(props: RecordsProps) {
  const inRouter = useInRouterContext();
  return inRouter ? <RoutedRecords {...props} /> : <LocalRecords {...props} />;
}

function RoutedRecords(props: RecordsProps) {
  const [params, setParams] = useSearchParams();
  const prefix = props.customerId === undefined ? '' : props.kind + '.';
  const filters = recordFiltersFromParams(scopedTableParams(params, prefix));
  const setFilters: FilterSetter = (action) => {
    setParams((previous) => {
      const scoped = scopedTableParams(previous, prefix);
      const current = recordFiltersFromParams(scoped);
      const next = typeof action === 'function' ? action(current) : action;
      return withScopedTableParams(previous, prefix, recordFiltersToParams(next, scoped));
    });
  };
  return <RecordsContent {...props} filters={filters} setFilters={setFilters} />;
}

function LocalRecords(props: RecordsProps) {
  const [filters, setFilters] = useState<RecordFilterState>({ selections: {}, ranges: {} });
  return <RecordsContent {...props} filters={filters} setFilters={setFilters} />;
}

function RecordsContent({
  headingLevel: Heading = 'h2',
  kind,
  records,
  optionValues = defaultOptionValues(),
  insuranceClassColors,
  customerId,
  onNew,
  onView,
  onCreateInvoice,
  onCreatePayment,
  onSecure,
  filters,
  setFilters,
}: RecordsProps & { filters: RecordFilterState; setFilters: FilterSetter }) {
  const [secureQuote, setSecureQuote] = useState<InsuranceRecord | null>(null);
  const [visibleKeys, setVisibleKeys] = useState<string[] | null>(null);
  const definitions = recordFiltersByKind[kind];
  const customerPolicyIds = new Set(
    records
      .filter((record) => record.kind === 'policies' && record.customerId === customerId)
      .map((record) => record.id),
  );
  const source = records.filter((record) => {
    if (record.kind !== kind) return false;
    if (customerId === undefined) return true;
    if (record.kind === 'endorsements') return customerPolicyIds.has(record.policyId ?? '');
    return record.customerId === customerId;
  });
  const options = recordFilterOptions('status', records, optionValues, kind);
  const companies = records
    .filter((record) => record.kind === 'companies')
    .map((record) => ({ value: record.id, label: record.name }));
  const rows = source.filter((record) => matchesRecordFilters(record, records, filters));
  const separateReferences = isDirectoryKind(kind);
  const columns: TableColumn<InsuranceRecord>[] = [
    {
      key: 'name',
      label: separateReferences ? 'Name' : 'Name / reference',
      hideable: false,
      minWidth: '28ch',
      sortValue: (record) =>
        kind === 'policies' ? record.policyNumber || 'Policy pending' : record.name,
      render: (record) =>
        separateReferences ? (
          <RecordLink record={record} onView={onView}>
            <strong>{record.name}</strong>
            {kind === 'customers' && record.status === DELETED_STATUS && (
              <StatusBadge label={DELETED_STATUS} tone={statusTone(DELETED_STATUS)} />
            )}
          </RecordLink>
        ) : (
          <RecordLink record={record} onView={onView}>
            <strong>
              {kind === 'policies' ? record.policyNumber || 'Policy pending' : record.name}
            </strong>
            <small className="cell-sub">{record.reference}</small>
          </RecordLink>
        ),
    },
    ...(separateReferences
      ? [
          {
            key: 'reference',
            label: 'Reference ID',
            ...(kind === 'companies' || kind === 'suppliers'
              ? { fixedWidth: DIRECTORY_REFERENCE_FIXED_WIDTH }
              : { minWidth: DIRECTORY_REFERENCE_MIN_WIDTH }),
            sortValue: (record: InsuranceRecord) => record.reference,
            render: (record: InsuranceRecord) =>
              kind === 'companies' || kind === 'suppliers' ? (
                <LinkedResource id={record.id} kind={kind} records={records} onView={onView} />
              ) : (
                record.reference || '—'
              ),
          },
        ]
      : []),
    ...(kind === 'customers'
      ? [
          {
            key: 'address',
            label: 'Full address',
            sortValue: (record: InsuranceRecord) =>
              [record.address, record.state, record.postcode].filter(Boolean).join(', '),
            render: (record: InsuranceRecord) =>
              [record.address, record.state, record.postcode]
                .filter((part) => part?.trim())
                .join(', ') || '—',
          },
          {
            key: 'primaryContact',
            label: 'Primary contact',
            sortValue: (record: InsuranceRecord) => record.contacts?.[0]?.name,
            render: (record: InsuranceRecord) => record.contacts?.[0]?.name || '—',
          },
          {
            key: 'state',
            label: 'State',
            sortValue: (record: InsuranceRecord) => record.state,
            render: (record: InsuranceRecord) => record.state || '—',
          },
        ]
      : []),
    ...(kind === 'users'
      ? [
          {
            key: 'alias',
            label: 'Alias',
            sortValue: (record: InsuranceRecord) => record.alias,
            render: (record: InsuranceRecord) => '@' + record.alias,
          },
        ]
      : []),
    ...fieldsByKind[kind].flatMap<TableColumn<InsuranceRecord>>((field) => {
      const relationship = field.relationship;
      if (!relationship) return [];
      if (field.key === 'createdBy') return [];
      if (field.key === 'securedBy') {
        return [
          {
            key: field.key,
            label: 'Secured',
            sortValue: (record: InsuranceRecord) => record.securedDate,
            render: (record: InsuranceRecord) => (
              <LinkedResource
                id={record.securedBy}
                kind="users"
                records={records}
                onView={onView}
                descriptionSuffix={record.securedDate ? formatDate(record.securedDate) : undefined}
              />
            ),
          },
        ];
      }
      if (kind === 'policies' && field.key === 'rootPolicyId') return [];
      if (customerId !== undefined && field.key === 'customerId') return [];
      return [
        {
          key: field.key,
          label: field.label,
          ...(relationship === 'companies' || relationship === 'suppliers'
            ? { fixedWidth: DIRECTORY_REFERENCE_FIXED_WIDTH }
            : {
                minWidth: isDirectoryKind(relationship)
                  ? `max(28ch, ${DIRECTORY_REFERENCE_MIN_WIDTH})`
                  : '28ch',
              }),
          sortValue: (record: InsuranceRecord) =>
            records.find((item) => item.id === record[field.key] && item.kind === relationship)
              ?.name,
          render: (record: InsuranceRecord) => (
            <LinkedResource
              id={record[field.key]}
              kind={relationship}
              records={records}
              onView={onView}
            />
          ),
        },
      ];
    }),
    ...(['policies', 'quotes'].includes(kind)
      ? [
          {
            key: 'class',
            label: 'Class',
            sortValue: (record: InsuranceRecord) => record.insuranceClass,
            render: (record: InsuranceRecord) => (
              <InsuranceClassChip value={record.insuranceClass} colors={insuranceClassColors} />
            ),
          },
          ...(kind === 'quotes'
            ? [
                {
                  key: 'expiry',
                  label: 'Expiry',
                  sortValue: (record: InsuranceRecord) => record.expiryDate,
                  render: (record: InsuranceRecord) => formatDate(record.expiryDate),
                },
              ]
            : []),
        ]
      : []),
    ...(kind === 'policies'
      ? [
          {
            key: 'renewable',
            label: 'Renewable',
            align: 'center' as const,
            sortValue: (record: InsuranceRecord) => policyRenewalStatus(record, records),
            render: (record: InsuranceRecord) => (
              <PolicyRenewalIndicator status={policyRenewalStatus(record, records)} />
            ),
          },
          {
            key: 'issuingDate',
            label: 'Issued date',
            align: 'right' as const,
            tone: 'warning' as const,
            sortValue: (record: InsuranceRecord) => record.issuingDate,
            render: (record: InsuranceRecord) => formatDate(record.issuingDate),
          },
          {
            key: 'effectiveDate',
            label: 'Effective date',
            align: 'right' as const,
            tone: 'success' as const,
            sortValue: (record: InsuranceRecord) => record.effectiveDate,
            render: (record: InsuranceRecord) => formatDate(record.effectiveDate),
          },
          {
            key: 'expiry',
            label: 'Expiry',
            align: 'right' as const,
            tone: 'danger' as const,
            sortValue: (record: InsuranceRecord) => record.expiryDate,
            render: (record: InsuranceRecord) => formatDate(record.expiryDate),
          },
        ]
      : []),
    ...(kind === 'invoices'
      ? [
          {
            key: 'amount',
            label: 'Total (MYR)',
            sortValue: (record: InsuranceRecord) => record.amount,
            align: 'right' as const,
            render: (record: InsuranceRecord) => (record.amount ?? 0).toFixed(2),
          },
          {
            key: 'paid',
            label: 'Paid (MYR)',
            sortValue: invoicePaidAmount,
            align: 'right' as const,
            render: (record: InsuranceRecord) => invoicePaidAmount(record).toFixed(2),
          },
        ]
      : []),
    ...(kind === 'endorsements'
      ? [
          {
            key: 'type',
            label: 'Type',
            sortValue: (record: InsuranceRecord) => record.endorsementType,
            render: (record: InsuranceRecord) => record.endorsementType ?? '—',
          },
        ]
      : []),
    {
      key: 'createdDate',
      label: 'Created',
      sortValue: (record) => record.createdDate,
      render: (record) => (
        <LinkedResource
          id={record.createdBy}
          kind="users"
          records={records}
          onView={onView}
          descriptionSuffix={record.createdDate ? formatDate(record.createdDate) : undefined}
        />
      ),
    },
    ...(['policies', 'quotes', 'invoices'].includes(kind)
      ? [
          {
            key: 'cancellationDate',
            label: 'Cancelled',
            sortValue: (record: InsuranceRecord) => record.cancellationDate,
            render: (record: InsuranceRecord) => (
              <LinkedResource
                id={record.cancelledBy}
                kind="users"
                records={records}
                onView={onView}
                descriptionSuffix={
                  record.cancellationDate ? formatDate(record.cancellationDate) : undefined
                }
              />
            ),
          },
        ]
      : []),
    ...(kind === 'customers'
      ? []
      : [
          {
            key: 'status',
            label: 'Status',
            sortValue: (record: InsuranceRecord) => recordStatus(record, records),
            render: (record: InsuranceRecord) => {
              const status = recordStatus(record, records);
              return <StatusBadge label={status} tone={statusTone(status)} />;
            },
          },
        ]),
    {
      key: 'actions',
      label: 'Actions',
      align: 'center',
      hideable: false,
      render: (record) => (
        <RecordActions
          record={record}
          records={records}
          onView={onView}
          onCreateInvoice={onCreateInvoice}
          onCreatePayment={onCreatePayment}
          onSecure={onSecure ? setSecureQuote : undefined}
        />
      ),
    },
  ];
  if (kind === 'policies') {
    const priority = (key: string) => {
      const index = policyColumnOrder.indexOf(key);
      return index < 0 ? policyColumnOrder.length : index;
    };
    columns.sort((first, second) => priority(first.key) - priority(second.key));
  }
  const activeKeys = visibleKeys ?? columns.map((column) => column.key);
  const filterCount =
    Object.values(filters.selections).filter((values) => values.length > 0).length +
    Object.values(filters.ranges).filter((value) => value.from || value.to).length +
    [
      filters.expiryBefore,
      filters.expiryAfter,
      filters.createdBefore,
      filters.issued,
      filters.excludeRenewed,
      filters.showDeleted,
    ].filter((value) => value !== undefined).length;
  function clear() {
    setFilters({ selections: {}, ranges: {} });
  }
  return (
    <section className={customerId === undefined ? 'screen resource-screen' : 'section-heading'}>
      {customerId === undefined ? (
        <div className="screen-heading">
          <h1>{entityLabels[kind].plural}</h1>
          {onNew && (
            <div className="heading-actions">
              <button className="q-button q-primary" type="button" onClick={onNew}>
                + New {entityLabels[kind].singular.toLowerCase()}
              </button>
            </div>
          )}
        </div>
      ) : (
        <Heading>{entityLabels[kind].plural}</Heading>
      )}
      <ResourceTable
        preferenceKey={'records:' + kind + (customerId === undefined ? ':all' : ':customer')}
        queryPrefix={customerId === undefined ? '' : kind + '.'}
        stickyHeader
        rows={rows}
        columns={columns}
        rowKey={(record) => record.id}
        onRowClick={onView}
        visibleKeys={activeKeys}
        onVisibleKeysChange={setVisibleKeys}
        emptyMessage={'No ' + entityLabels[kind].plural.toLowerCase() + ' match these filters.'}
        searchFields={[
          (record) => record.name,
          (record) => record.reference,
          (record) => record.policyNumber,
          (record) => record.description,
          (record) => record.insured,
          (record) => records.find((item) => item.id === record.customerId)?.name,
        ]}
        filters={{
          count: filterCount,
          content: (
            <>
              <div className="record-checkbox-filters">
                <label className="policy-checkbox">
                  <input
                    type="checkbox"
                    aria-description="Include deleted records"
                    checked={filters.showDeleted ?? false}
                    onChange={(event) => {
                      const showDeleted = event.target.checked;
                      setFilters((previous) => ({ ...previous, showDeleted }));
                    }}
                  />
                  <span>Deleted</span>
                </label>
                {kind === 'policies' && (
                  <>
                    <label className="policy-checkbox">
                      <input
                        type="checkbox"
                        aria-description="Filter policies without an issue date"
                        checked={filters.issued === false}
                        onChange={(event) => {
                          const checked = event.target.checked;
                          setFilters((previous) => {
                            const next = { ...previous };
                            if (checked) {
                              next.issued = false;
                              if (
                                !previous.ranges.createdDate?.from &&
                                !previous.ranges.createdDate?.to
                              )
                                next.ranges = {
                                  ...previous.ranges,
                                  createdDate: policyCreationLookback(),
                                };
                            } else {
                              delete next.issued;
                            }
                            return next;
                          });
                        }}
                      />
                      <span>Unissued</span>
                    </label>
                    <label className="policy-checkbox">
                      <input
                        type="checkbox"
                        aria-description="Exclude renewed policies"
                        checked={filters.excludeRenewed ?? false}
                        onChange={(event) => {
                          const checked = event.target.checked;
                          setFilters((previous) => ({
                            ...previous,
                            excludeRenewed: checked || undefined,
                          }));
                        }}
                      />
                      <span>Renewed</span>
                    </label>
                  </>
                )}
              </div>
              {definitions?.map((definition) => {
                if (customerId !== undefined && definition.key === 'customerId') return null;
                if (definition.type === 'multi') {
                  const isCompany = definition.key === 'companyId';
                  const isSupplier = definition.key === 'supplierId';
                  const isClass = definition.key === 'insuranceClass';
                  const filterOptions = recordFilterOptions(
                    definition.key,
                    records,
                    optionValues,
                    kind,
                  );
                  return (
                    <MultiSelect
                      key={definition.key}
                      label={definition.label}
                      options={
                        isCompany || isSupplier
                          ? filterOptions.map((option) => ({
                              ...option,
                              description: records.find((record) => record.id === option.value)
                                ?.reference,
                            }))
                          : filterOptions
                      }
                      renderOption={
                        isClass || isCompany || isSupplier
                          ? selectionOptionRenderer(definition.key, records, insuranceClassColors)
                          : undefined
                      }
                      value={filters.selections[definition.key] ?? []}
                      onChange={(values) =>
                        setFilters((previous) => ({
                          ...previous,
                          selections: { ...previous.selections, [definition.key]: values },
                        }))
                      }
                    />
                  );
                }
                return (
                  <div
                    className="range-filter"
                    role="group"
                    aria-label={definition.label}
                    key={definition.key}
                  >
                    <span className="filter-label">{definition.label}</span>
                    <DateRangePicker
                      value={filters.ranges[definition.key] ?? { from: null, to: null }}
                      onChange={(value) =>
                        setFilters((previous) => ({
                          ...previous,
                          ranges: { ...previous.ranges, [definition.key]: value },
                        }))
                      }
                      today={DEMO_DATE}
                      quick={{ forward: true, backward: true, current: true }}
                    />
                  </div>
                );
              })}
              {!definitions && (
                <>
                  {kind === 'suppliers' && (
                    <Select
                      label="Agency"
                      options={companies}
                      value={filters.selections.companyId?.[0] ?? null}
                      onChange={(value) =>
                        setFilters((previous) => ({
                          ...previous,
                          selections: { ...previous.selections, companyId: value ? [value] : [] },
                        }))
                      }
                      display="chip"
                      renderOption={selectionOptionRenderer('companyId', records)}
                    />
                  )}
                  {kind !== 'customers' && (
                    <MultiSelect
                      label="Status"
                      options={options}
                      value={filters.selections.status ?? []}
                      onChange={(value) =>
                        setFilters((previous) => ({
                          ...previous,
                          selections: { ...previous.selections, status: value },
                        }))
                      }
                    />
                  )}
                  <div className="range-filter">
                    <span className="filter-label">Created date range</span>
                    <DateRangePicker
                      value={filters.ranges.createdDate ?? { from: null, to: null }}
                      onChange={(value) =>
                        setFilters((previous) => ({
                          ...previous,
                          ranges: { ...previous.ranges, createdDate: value },
                        }))
                      }
                      today={DEMO_DATE}
                      quick={{ forward: true, backward: true, current: true }}
                    />
                  </div>
                </>
              )}
              {(Object.keys(dateFilterLabels) as DateFilterKey[]).map((key) => {
                const value = filters.ranges[key];
                if (!value?.from && !value?.to) return null;
                if (
                  definitions?.some(
                    (definition) => definition.type === 'date' && definition.key === key,
                  )
                )
                  return null;
                if (!definitions && key === 'createdDate') return null;
                return (
                  <button
                    key={key}
                    className="q-button"
                    type="button"
                    onClick={() =>
                      setFilters((previous) => {
                        const ranges = { ...previous.ranges };
                        delete ranges[key];
                        return { ...previous, ranges };
                      })
                    }
                  >
                    {dateFilterLabels[key]} {value.from ?? '…'} – {value.to ?? '…'} ×
                  </button>
                );
              })}
              {(
                [
                  'expiryBefore',
                  'expiryAfter',
                  'createdBefore',
                  'issued',
                  'excludeRenewed',
                ] as const
              ).map((key) =>
                filters[key] === undefined ||
                (kind === 'policies' &&
                  (key === 'excludeRenewed' ||
                    (key === 'issued' && filters.issued === false))) ? null : (
                  <button
                    key={key}
                    className="q-button"
                    type="button"
                    onClick={() =>
                      setFilters((previous) => {
                        const next = { ...previous };
                        delete next[key];
                        return next;
                      })
                    }
                  >
                    {
                      {
                        expiryBefore: 'Expires before',
                        expiryAfter: 'Expires after',
                        createdBefore: 'Created before',
                        issued: 'Issued',
                        excludeRenewed: 'Exclude renewed',
                      }[key]
                    }{' '}
                    {String(filters[key])} ×
                  </button>
                ),
              )}
              <button className="q-button" type="button" onClick={clear}>
                Clear filters
              </button>
            </>
          ),
        }}
      />
      {secureQuote && onSecure && (
        <SecureQuoteDialog
          key={secureQuote.id}
          quote={secureQuote}
          records={records}
          onSecure={onSecure}
          onClose={() => setSecureQuote(null)}
        />
      )}
    </section>
  );
}
