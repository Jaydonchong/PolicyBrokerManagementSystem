import { StatusBadge, TableList, type TableColumn } from '@qbe/ui';
import { useState } from 'react';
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
}: {
  record: InsuranceRecord;
  records: InsuranceRecord[];
  onViewRecord: (record: InsuranceRecord) => void;
}) {
  const [visibleKeys, setVisibleKeys] = useState([
    'name',
    'issuingDate',
    'amount',
    'status',
    'actions',
  ]);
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
      render: (invoice) => (
        <>
          <strong>{invoice.name}</strong>
          <small className="cell-sub">{invoice.reference}</small>
        </>
      ),
    },
    {
      key: 'issuingDate',
      label: 'Issuing date',
      render: (invoice) => formatDate(invoice.issuingDate),
    },
    { key: 'amount', label: 'Total (MYR)', render: (invoice) => (invoice.amount ?? 0).toFixed(2) },
    {
      key: 'status',
      label: 'Status',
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
      hideable: false,
      render: (invoice) => (
        <button className="q-button" type="button" onClick={() => onViewRecord(invoice)}>
          Open
        </button>
      ),
    },
  ];
  return (
    <section className="section-heading">
      <h2>Invoices</h2>
      <TableList
        rows={invoices}
        columns={columns}
        rowKey={(invoice) => invoice.id}
        visibleKeys={visibleKeys}
        onVisibleKeysChange={setVisibleKeys}
        emptyMessage="No invoices include this record as an item."
        searchFields={[(invoice) => invoice.name, (invoice) => invoice.reference]}
      />
    </section>
  );
}
