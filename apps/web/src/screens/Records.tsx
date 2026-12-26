import {
  DateRangePicker,
  MultiSelect,
  Select,
  StatusBadge,
  TableList,
  type DateRange,
  type TableColumn,
} from '@qbe/ui';
import { useState } from 'react';
import { fieldsByKind } from '../data/fields';
import { defaultOptionValues, type OptionValues } from '../data/optionValues';
import {
  matchesRecordFilters,
  recordFilterOptions,
  recordFiltersByKind,
  type RecordFilterState,
} from '../data/recordFilters';
import { LinkedResource } from './LinkedResource';
import { RecordActions } from './RecordActions';
import { RecordLink } from './RecordLink';
import './Records.css';
import {
  DEMO_DATE,
  entityLabels,
  formatDate,
  policyRenewalStatus,
  recordStatus,
  statusTone,
  type EntityKind,
  type InsuranceRecord,
} from '../data/model';

interface RecordsProps {
  kind: EntityKind;
  records: InsuranceRecord[];
  optionValues?: OptionValues;
  customerId?: string;
  onNew?: () => void;
  onView: (record: InsuranceRecord) => void;
  onCreateInvoice?: (record: InsuranceRecord) => void;
}

export function Records({
  kind,
  records,
  optionValues = defaultOptionValues(),
  customerId,
  onNew,
  onView,
  onCreateInvoice,
}: RecordsProps) {
  const [company, setCompany] = useState<string | null>(null);
  const [statuses, setStatuses] = useState<string[]>([]);
  const [range, setRange] = useState<DateRange>({ from: null, to: null });
  const [filters, setFilters] = useState<RecordFilterState>({ selections: {}, ranges: {} });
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
  const rows = source.filter((record) => {
    if (definitions) return matchesRecordFilters(record, records, filters);
    const date = record.createdDate;
    const matchesDate =
      (!range.from || (!!date && date >= range.from)) &&
      (!range.to || (!!date && date <= range.to));
    return (
      (!company || record.companyId === company || record.id === company) &&
      (!statuses.length || statuses.includes(recordStatus(record, records))) &&
      matchesDate
    );
  });
  const columns: TableColumn<InsuranceRecord>[] = [
    {
      key: 'name',
      label: 'Name / reference',
      hideable: false,
      minWidth: '28ch',
      sortValue: (record) =>
        kind === 'policies' ? record.policyNumber || 'Policy pending' : record.name,
      render: (record) => (
        <RecordLink record={record} onView={onView}>
          <strong>
            {kind === 'policies' ? record.policyNumber || 'Policy pending' : record.name}
          </strong>
          <small className="cell-sub">{record.reference}</small>
        </RecordLink>
      ),
    },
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
            key: 'contact',
            label: 'Main contact',
            sortValue: (record: InsuranceRecord) => record.contact,
            render: (record: InsuranceRecord) => record.contact || '—',
          },
          {
            key: 'state',
            label: 'State',
            sortValue: (record: InsuranceRecord) => record.state,
            render: (record: InsuranceRecord) => record.state || '—',
          },
          {
            key: 'email',
            label: 'Primary email',
            sortValue: (record: InsuranceRecord) => record.email,
            render: (record: InsuranceRecord) => record.email || '—',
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
          {
            key: 'role',
            label: 'Access',
            sortValue: (record: InsuranceRecord) => record.role,
            render: (record: InsuranceRecord) => record.role,
          },
        ]
      : []),
    ...fieldsByKind[kind].flatMap((field) => {
      const relationship = field.relationship;
      if (!relationship) return [];
      if (kind === 'policies' && field.key === 'rootPolicyId') return [];
      if (customerId !== undefined && field.key === 'customerId') return [];
      return [
        {
          key: field.key,
          label: field.label,
          minWidth: '28ch',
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
            render: (record: InsuranceRecord) => record.insuranceClass ?? '—',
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
            sortValue: (record: InsuranceRecord) => policyRenewalStatus(record, records),
            render: (record: InsuranceRecord) => {
              const status = policyRenewalStatus(record, records);
              return status === '-' ? (
                status
              ) : (
                <StatusBadge label={status} tone={statusTone(status)} />
              );
            },
          },
          {
            key: 'issuingDate',
            label: 'Issuing date',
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
    ...(kind === 'policies'
      ? [
          {
            key: 'createdDate',
            label: 'Created date',
            align: 'right' as const,
            sortValue: (record: InsuranceRecord) => record.createdDate,
            render: (record: InsuranceRecord) => formatDate(record.createdDate),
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
        />
      ),
    },
  ];
  const activeKeys =
    visibleKeys ??
    columns
      .filter((column) => kind !== 'policies' || !['createdBy', 'createdDate'].includes(column.key))
      .map((column) => column.key);
  const filterCount = definitions
    ? Object.values(filters.selections).filter((values) => values.length > 0).length +
      Object.values(filters.ranges).filter((value) => value.from || value.to).length
    : [Boolean(company), statuses.length > 0, Boolean(range.from || range.to)].filter(Boolean)
        .length;
  function clear() {
    setCompany(null);
    setStatuses([]);
    setRange({ from: null, to: null });
    setFilters({ selections: {}, ranges: {} });
  }
  return (
    <section className={customerId === undefined ? 'screen' : 'section-heading'}>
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
        <h2>{entityLabels[kind].plural}</h2>
      )}
      <TableList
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
              {definitions?.map((definition) => {
                if (customerId !== undefined && definition.key === 'customerId') return null;
                if (definition.type === 'multi') {
                  return (
                    <MultiSelect
                      key={definition.key}
                      label={definition.label}
                      options={recordFilterOptions(definition.key, records, optionValues, kind)}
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
                      label="Company"
                      options={companies}
                      value={company}
                      onChange={setCompany}
                      display="chip"
                    />
                  )}
                  {kind !== 'customers' && (
                    <MultiSelect
                      label="Status"
                      options={options}
                      value={statuses}
                      onChange={setStatuses}
                    />
                  )}
                  <div className="range-filter">
                    <span className="filter-label">Created date range</span>
                    <DateRangePicker
                      value={range}
                      onChange={setRange}
                      today={DEMO_DATE}
                      quick={{ forward: true, backward: true, current: true }}
                    />
                  </div>
                </>
              )}
              <button className="q-button" type="button" onClick={clear}>
                Clear filters
              </button>
            </>
          ),
        }}
      />
    </section>
  );
}
