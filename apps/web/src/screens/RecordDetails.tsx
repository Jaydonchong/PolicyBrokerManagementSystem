import { DocumentList, StatusBadge } from '@qbe/ui';
import { fieldsByKind } from '../data/fields';
import {
  entityLabels,
  formatDate,
  recordStatus,
  statusTone,
  type InsuranceRecord,
  type StoredDocument,
} from '../data/model';

export function RecordDetails({
  record,
  records,
  onEdit,
  onDelete,
  onBack,
  onAddDocuments,
  onRemoveDocument,
  onOpenDocument,
  openedDocument,
  onCloseDocument,
}: {
  record: InsuranceRecord;
  records: InsuranceRecord[];
  onEdit: () => void;
  onDelete: () => void;
  onBack: () => void;
  onAddDocuments: (files: File[]) => void;
  onRemoveDocument: (id: string) => void;
  onOpenDocument: (id: string) => void;
  openedDocument?: StoredDocument;
  onCloseDocument: () => void;
}) {
  const status = recordStatus(record);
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
          <StatusBadge label={status} tone={statusTone(status)} />
        </div>
        <div className="heading-actions">
          <button className="q-button" type="button" onClick={onDelete}>
            Delete
          </button>
          <button className="q-button q-primary" type="button" onClick={onEdit}>
            Edit record
          </button>
        </div>
      </div>
      <dl className="q-surface detail-grid">
        {fieldsByKind[record.kind].map((field) => {
          const value = record[field.key];
          const display = field.relationship
            ? (records.find((item) => item.id === value)?.name ?? '—')
            : field.input === 'date'
              ? formatDate(value)
              : value || '—';
          return (
            <div key={field.key}>
              <dt>{field.label}</dt>
              <dd>{display}</dd>
            </div>
          );
        })}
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
          {record.items.length ? (
            <ul>
              {record.items.map((item) => (
                <li key={item.id}>
                  {item.description || item.type} · {item.quantity} × MYR{' '}
                  {item.unitPrice.toFixed(2)}
                </li>
              ))}
            </ul>
          ) : (
            <p>No invoice items.</p>
          )}
        </section>
      )}
      {['customers', 'quotes', 'policies', 'invoices', 'endorsements'].includes(record.kind) && (
        <section className="section-heading">
          <h2>Documents</h2>
          <p>Files are stored in this browser for the prototype. Maximum 1 MB per file.</p>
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
