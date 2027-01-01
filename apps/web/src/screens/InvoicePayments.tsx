import { type TableColumn } from '@qbe/ui';
import { useState } from 'react';
import { formatDate, type InsuranceRecord, type Payment } from '../data/model';
import { ResourceTable } from './ResourceTable';

export function InvoicePayments({
  invoice,
  records,
  onCreate,
  headingLevel: Heading = 'h2',
}: {
  invoice: InsuranceRecord;
  records: InsuranceRecord[];
  onCreate?: () => void;
  headingLevel?: 'h2' | 'h3';
}) {
  const [visibleKeys, setVisibleKeys] = useState([
    'reference',
    'remarks',
    'amount',
    'paidBy',
    'createdDate',
    'createdBy',
  ]);
  const columns: TableColumn<Payment>[] = [
    {
      key: 'reference',
      label: 'Reference ID',
      hideable: false,
      render: (payment) => payment.reference,
    },
    { key: 'remarks', label: 'Remarks', render: (payment) => payment.remarks || '—' },
    {
      key: 'amount',
      label: 'Amount paid (MYR)',
      align: 'right',
      sortValue: (payment) => payment.amount,
      render: (payment) => payment.amount.toFixed(2),
    },
    { key: 'paidBy', label: 'Paid by', render: (payment) => payment.paidBy },
    {
      key: 'createdDate',
      label: 'Created date',
      sortValue: (payment) => payment.createdDate,
      render: (payment) => formatDate(payment.createdDate),
    },
    {
      key: 'createdBy',
      label: 'Created by',
      render: (payment) =>
        records.find((record) => record.id === payment.createdBy)?.name ?? payment.createdBy,
    },
  ];
  return (
    <section className="section-heading">
      <div className="screen-heading">
        <Heading>Payments</Heading>
        {onCreate && (
          <button className="q-button q-primary" type="button" onClick={onCreate}>
            Create payment
          </button>
        )}
      </div>
      <ResourceTable
        preferenceKey="invoice-payments"
        queryPrefix="payments."
        rows={invoice.payments ?? []}
        columns={columns}
        rowKey={(payment) => payment.id}
        visibleKeys={visibleKeys}
        onVisibleKeysChange={setVisibleKeys}
        emptyMessage="No payments recorded for this invoice."
        searchFields={[
          (payment) => payment.reference,
          (payment) => payment.paidBy,
          (payment) => payment.remarks,
        ]}
      />
    </section>
  );
}
