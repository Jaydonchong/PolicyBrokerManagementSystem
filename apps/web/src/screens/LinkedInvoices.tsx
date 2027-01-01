import { StatusBadge, type TableColumn } from '@qbe/ui';
import { useState } from 'react';
import { RecordActions } from './RecordActions';
import { RecordLink } from './RecordLink';
import { ResourceTable } from './ResourceTable';
import {
  formatDate,
  invoiceItemKinds,
  recordStatus,
  statusTone,
  type InsuranceRecord,
} from '../data/model';

export function LinkedInvoices({
  record,
  records,
  onViewRecord,
  headingLevel: Heading = 'h2',
}: {
  record: InsuranceRecord;
  records: InsuranceRecord[];
  onViewRecord: (record: InsuranceRecord) => void;
  headingLevel?: 'h2' | 'h3';
}) {
  const isPolicy = record.kind === 'policies';
  const [visibleKeys, setVisibleKeys] = useState(
    isPolicy
      ? ['name', 'issuingDate', 'status']
      : ['name', 'issuingDate', 'amount', 'status', 'actions'],
  );
  const invoices = records.filter(
    (invoice) =>
      invoice.kind === 'invoices' &&
      invoice.items?.some(
        (item) => item.referenceId === record.id && invoiceItemKinds[item.type] === record.kind,
      ),
  );
  const columns: TableColumn<InsuranceRecord>[] = [
    {
      key: 'name',
      label: 'Name / reference',
      hideable: false,
      minWidth: isPolicy ? '12rem' : undefined,
      render: (invoice) => (
        <>
          <RecordLink record={invoice} onView={onViewRecord}>
            <strong>{invoice.name}</strong>
            <small className="cell-sub">{invoice.reference}</small>
          </RecordLink>
          {isPolicy && <RecordActions record={invoice} onView={onViewRecord} contextMenuOnly />}
        </>
      ),
    },
    {
      key: 'issuingDate',
      label: 'Issuing date',
      fixedWidth: isPolicy ? '8rem' : undefined,
      render: (invoice) => formatDate(invoice.issuingDate),
    },
    {
      key: 'amount',
      label: 'Total (MYR)',
      align: 'right',
      render: (invoice) => (invoice.amount ?? 0).toFixed(2),
    },
    {
      key: 'status',
      label: 'Status',
      fixedWidth: isPolicy ? '6rem' : undefined,
      render: (invoice) => (
        <StatusBadge
          label={recordStatus(invoice, records)}
          tone={statusTone(recordStatus(invoice, records))}
        />
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'center',
      hideable: false,
      render: (invoice) => <RecordActions record={invoice} onView={onViewRecord} />,
    },
  ];
  return (
    <section className="section-heading">
      <Heading>Invoices</Heading>
      <ResourceTable
        preferenceKey={'linked-invoices:' + record.kind}
        queryPrefix="invoices."
        rows={invoices}
        columns={
          isPolicy
            ? columns.filter((column) => !['amount', 'actions'].includes(column.key))
            : columns
        }
        rowKey={(invoice) => invoice.id}
        visibleKeys={visibleKeys}
        onVisibleKeysChange={setVisibleKeys}
        emptyMessage="No invoices include this record as an item."
        searchFields={[(invoice) => invoice.name, (invoice) => invoice.reference]}
      />
    </section>
  );
}
