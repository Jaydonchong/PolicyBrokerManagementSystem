import { DocumentList, StatusBadge, TableList, type TableColumn } from '@qbe/ui';
import { useState } from 'react';
import { fieldsByKind } from '../data/fields';
import { LinkedInvoices } from './LinkedInvoices';
import { LinkedResource } from './LinkedResource';
import { PolicyEndorsements } from './PolicyEndorsements';
import { PolicyChangeDiff } from './PolicyChangeDiff';
import { Records } from './Records';
import {
  entityLabels,
  canCreateInvoice,
  formatDate,
  recordStatus,
  statusTone,
  type InsuranceRecord,
  type InvoiceItem,
  type StoredDocument,
} from '../data/model';

export function RecordDetails({
  record,
  records,
  onEdit,
  onRenew,
  onCreateEndorsement,
  onCreateInvoice,
  onDelete,
  onBack,
  onViewRecord,
  onAddDocuments,
  onRemoveDocument,
  onOpenDocument,
  openedDocument,
  onCloseDocument,
}: {
  record: InsuranceRecord;
  records: InsuranceRecord[];
  onEdit: () => void;
  onRenew?: () => void;
  onCreateEndorsement?: () => void;
  onCreateInvoice?: (record: InsuranceRecord) => void;
  onDelete: () => void;
  onBack: () => void;
  onViewRecord: (record: InsuranceRecord) => void;
  onAddDocuments: (files: File[]) => void;
  onRemoveDocument: (id: string) => void;
  onOpenDocument: (id: string) => void;
  openedDocument?: StoredDocument;
  onCloseDocument: () => void;
}) {
  const status = recordStatus(record, records);
  return (
    <section className="screen">
      <button className="q-link-button back-link" type="button" onClick={onBack}>
        ← {entityLabels[record.kind].plural}
      </button>
      <div className="screen-heading">
        <div>
          <span className="eyebrow">
            {entityLabels[record.kind].singular} · {record.reference}
          </span>
          <h1>{record.name}</h1>
        </div>
        <div className="heading-actions">
          <button className="q-button" type="button" onClick={onDelete}>
            Delete
          </button>
          {onCreateInvoice && canCreateInvoice(record, records) && (
            <button className="q-button" type="button" onClick={() => onCreateInvoice(record)}>
              Create invoice
            </button>
          )}
          {record.kind === 'policies' && onCreateEndorsement && (
            <button className="q-button" type="button" onClick={onCreateEndorsement}>
              Create endorsement
            </button>
          )}
          {record.kind === 'policies' && record.renewable === 'Renewable' && onRenew && (
            <button className="q-button" type="button" onClick={onRenew}>
              Renew
            </button>
          )}
          <button className="q-button q-primary" type="button" onClick={onEdit}>
            Edit record
          </button>
        </div>
      </div>
      <dl className="q-surface detail-grid">
        {fieldsByKind[record.kind]
          .filter((field) => field.key !== 'status')
          .map((field) => {
            const value = record[field.key];
            const display = field.relationship ? (
              <LinkedResource
                id={value}
                kind={field.relationship}
                records={records}
                onView={onViewRecord}
              />
            ) : field.input === 'date' ? (
              formatDate(value)
            ) : (
              value || '—'
            );
            return (
              <div key={field.key}>
                <dt>{field.label}</dt>
                <dd>{display}</dd>
              </div>
            );
          })}
        {record.kind !== 'customers' && (
          <div>
            <dt>Status</dt>
            <dd>
              <StatusBadge label={status} tone={statusTone(status)} />
            </dd>
          </div>
        )}
        {record.kind === 'invoices' && (
          <div>
            <dt>Total (MYR)</dt>
            <dd>{(record.amount ?? 0).toFixed(2)}</dd>
          </div>
        )}
      </dl>
      {record.items && (
        <section className="section-heading">
          <h2>Invoice items</h2>
          <InvoiceItemTable items={record.items} records={records} onViewRecord={onViewRecord} />
        </section>
      )}
      {record.kind === 'policies' && (
        <PolicyEndorsements
          policyId={record.id}
          records={records}
          onViewRecord={onViewRecord}
          onCreateInvoice={onCreateInvoice}
        />
      )}
      {record.kind === 'endorsements' && (
        <section className="section-heading">
          <h2>Policy changes</h2>
          <PolicyChangeDiff changes={record.change} />
        </section>
      )}
      {['policies', 'quotes', 'endorsements'].includes(record.kind) && (
        <LinkedInvoices record={record} records={records} onViewRecord={onViewRecord} />
      )}
      {record.kind === 'customers' &&
        (['policies', 'quotes', 'invoices', 'endorsements'] as const).map((kind) => (
          <Records
            key={kind}
            kind={kind}
            records={records}
            customerId={record.id}
            onView={onViewRecord}
            onCreateInvoice={onCreateInvoice}
          />
        ))}
      {['customers', 'quotes', 'policies', 'invoices', 'endorsements'].includes(record.kind) && (
        <section className="section-heading">
          <h2>Documents</h2>
          <p>Files are stored in this browser. Maximum 1 MB per file.</p>
          <DocumentList
            documents={record.documents ?? []}
            onAdd={onAddDocuments}
            onRemove={onRemoveDocument}
            onOpen={onOpenDocument}
          />
          {openedDocument && (
            <div className="q-surface document-preview">
              <strong>{openedDocument.name}</strong>
              <span>
                {openedDocument.kind} · {openedDocument.sizeBytes} bytes
              </span>
              {openedDocument.dataUrl ? (
                <a href={openedDocument.dataUrl} download={openedDocument.name}>
                  Download file
                </a>
              ) : (
                <span>Sample metadata only. No file is attached.</span>
              )}
              <button className="q-button" type="button" onClick={onCloseDocument}>
                Close preview
              </button>
            </div>
          )}
        </section>
      )}
    </section>
  );
}

function InvoiceItemTable({
  items,
  records,
  onViewRecord,
}: {
  items: InvoiceItem[];
  records: InsuranceRecord[];
  onViewRecord: (record: InsuranceRecord) => void;
}) {
  const [visibleKeys, setVisibleKeys] = useState([
    'name',
    'type',
    'quantity',
    'unitPrice',
    'total',
  ]);
  const columns: TableColumn<InvoiceItem>[] = [
    {
      key: 'name',
      label: 'Name',
      hideable: false,
      render: (item) => {
        const linked =
          item.type === 'DISCOUNTS'
            ? undefined
            : records.find((record) => record.id === item.referenceId);
        const value = (label: string) =>
          linked ? (
            <button className="q-link-button" type="button" onClick={() => onViewRecord(linked)}>
              {label}
            </button>
          ) : (
            label
          );
        return (
          <>
            <strong>{value(linked?.name || item.description || item.type)}</strong>
            {linked?.reference && <small className="cell-sub">{value(linked.reference)}</small>}
            <small className="cell-sub">
              <strong>{value(linked?.id ?? item.id)}</strong>
            </small>
          </>
        );
      },
    },
    { key: 'type', label: 'Type', render: (item) => item.type },
    { key: 'quantity', label: 'Quantity', render: (item) => item.quantity },
    {
      key: 'unitPrice',
      label: 'Unit price (MYR)',
      align: 'right',
      render: (item) => item.unitPrice.toFixed(2),
    },
    {
      key: 'total',
      label: 'Total (MYR)',
      align: 'right',
      render: (item) => (item.quantity * item.unitPrice).toFixed(2),
    },
  ];
  return (
    <TableList
      rows={items}
      columns={columns}
      rowKey={(item) => item.id}
      visibleKeys={visibleKeys}
      onVisibleKeysChange={setVisibleKeys}
      emptyMessage="No invoice items."
    />
  );
}
