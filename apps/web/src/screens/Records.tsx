import {
  DateRangePicker,
  MultiSelect,
  Select,
  StatusBadge,
  TableList,
  TextFilter,
  type DateRange,
  type TableColumn,
} from '@qbe/ui';
import { useState } from 'react';
import {
  DEMO_DATE,
  entityLabels,
  formatDate,
  recordStatus,
  statusTone,
  type EntityKind,
  type InsuranceRecord,
} from '../data/model';

interface RecordsProps {
  kind: EntityKind;
  records: InsuranceRecord[];
  onNew: () => void;
  onView: (record: InsuranceRecord) => void;
}

export function Records({ kind, records, onNew, onView }: RecordsProps) {
  const [query, setQuery] = useState('');
  const [company, setCompany] = useState<string | null>(null);
  const [statuses, setStatuses] = useState<string[]>([]);
  const [range, setRange] = useState<DateRange>({ from: null, to: null });
  const [visibleKeys, setVisibleKeys] = useState<string[] | null>(null);
  const source = records.filter((record) => record.kind === kind);
  const options = Array.from(new Set(source.map(recordStatus)))
    .sort()
    .map((value) => ({ value, label: value }));
  const companies = records
    .filter((record) => record.kind === 'companies')
    .map((record) => ({ value: record.id, label: record.name }));
  const rows = source.filter((record) => {
    const searchable = [
      record.name,
      record.reference,
      record.policyNumber,
      record.description,
      record.insured,
      records.find((item) => item.id === record.customerId)?.name,
    ]
      .join(' ')
      .toLowerCase();
    const date = kind === 'policies' || kind === 'quotes' ? record.expiryDate : record.createdDate;
    const matchesDate =
      (!range.from || (!!date && date >= range.from)) &&
      (!range.to || (!!date && date <= range.to));
    return (
      searchable.includes(query.toLowerCase()) &&
      (!company || record.companyId === company || record.id === company) &&
      (!statuses.length || statuses.includes(recordStatus(record))) &&
      matchesDate
    );
  });
  const related = (id?: string) => records.find((record) => record.id === id)?.name ?? '—';
  const columns: TableColumn<InsuranceRecord>[] = [
    {
      key: 'name',
      label: 'Name / reference',
      hideable: false,
      render: (record) => (
        <>
          <strong>
            {kind === 'policies' ? record.policyNumber || 'Policy pending' : record.name}
          </strong>
          <small className="cell-sub">{record.reference}</small>
        </>
      ),
    },
    ...(kind === 'users'
      ? [
          { key: 'alias', label: 'Alias', render: (record: InsuranceRecord) => '@' + record.alias },
          { key: 'role', label: 'Access', render: (record: InsuranceRecord) => record.role },
        ]
      : []),
    ...(kind === 'suppliers'
      ? [
          {
            key: 'company',
            label: 'Company',
            render: (record: InsuranceRecord) => related(record.companyId),
          },
        ]
      : []),
    ...(['policies', 'quotes', 'invoices'].includes(kind)
      ? [
          {
            key: 'customer',
            label: 'Customer',
            render: (record: InsuranceRecord) => related(record.customerId),
          },
          {
            key: 'company',
            label: 'Company',
            render: (record: InsuranceRecord) => related(record.companyId),
          },
        ]
      : []),
    ...(['policies', 'quotes'].includes(kind)
      ? [
          {
            key: 'class',
            label: 'Class',
            render: (record: InsuranceRecord) => record.insuranceClass ?? '—',
          },
          {
            key: 'supplier',
            label: 'Supplier',
            render: (record: InsuranceRecord) => related(record.supplierId),
          },
          {
            key: 'expiry',
            label: 'Expiry',
            render: (record: InsuranceRecord) => formatDate(record.expiryDate),
          },
        ]
      : []),
    ...(kind === 'invoices'
      ? [
          {
            key: 'amount',
            label: 'Total (MYR)',
            render: (record: InsuranceRecord) => (record.amount ?? 0).toFixed(2),
          },
        ]
      : []),
    ...(kind === 'endorsements'
      ? [
          {
            key: 'policy',
            label: 'Policy',
            render: (record: InsuranceRecord) => related(record.policyId),
          },
          {
            key: 'type',
            label: 'Type',
            render: (record: InsuranceRecord) => record.endorsementType ?? '—',
          },
        ]
      : []),
    {
      key: 'status',
      label: 'Status',
      render: (record) => (
        <StatusBadge label={recordStatus(record)} tone={statusTone(recordStatus(record))} />
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      hideable: false,
      render: (record) => (
        <button type="button" className="q-button" onClick={() => onView(record)}>
          Open
        </button>
      ),
    },
  ];
  const activeKeys = visibleKeys ?? columns.map((column) => column.key);
  const filterCount = [
    Boolean(query),
    Boolean(company),
    statuses.length > 0,
    Boolean(range.from || range.to),
  ].filter(Boolean).length;
  function clear() {
    setQuery('');
    setCompany(null);
    setStatuses([]);
    setRange({ from: null, to: null });
  }
  return (
    <section className="screen">
      <div className="screen-heading">
        <div>
          <span className="eyebrow">Records</span>
          <h1>{entityLabels[kind].plural}</h1>
          <p>Search and manage {entityLabels[kind].plural.toLowerCase()}.</p>
        </div>
        <div className="heading-actions">
          <button className="q-button q-primary" type="button" onClick={onNew}>
            + New {entityLabels[kind].singular.toLowerCase()}
          </button>
        </div>
      </div>
      <TableList
        rows={rows}
        columns={columns}
        rowKey={(record) => record.id}
        visibleKeys={activeKeys}
        onVisibleKeysChange={setVisibleKeys}
        emptyMessage={'No ' + entityLabels[kind].plural.toLowerCase() + ' match these filters.'}
        filters={{
          count: filterCount,
          content: (
            <>
              <TextFilter label="Records" value={query} onChange={setQuery} />
              {['policies', 'quotes', 'invoices', 'suppliers'].includes(kind) && (
                <Select
                  label="Company"
                  options={companies}
                  value={company}
                  onChange={setCompany}
                  display="chip"
                />
              )}
              <MultiSelect
                label="Status"
                options={options}
                value={statuses}
                onChange={setStatuses}
              />
              <div className="range-filter">
                <span className="filter-label">
                  {kind === 'policies' || kind === 'quotes'
                    ? 'Expiry date range'
                    : 'Created date range'}
                </span>
                <DateRangePicker
                  value={range}
                  onChange={setRange}
                  today={DEMO_DATE}
                  quick={{ forward: true, backward: true, current: true }}
                />
              </div>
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
