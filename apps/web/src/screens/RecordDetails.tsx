import { Dialog, StatusBadge, useDialogDismiss, type TableColumn } from '@qbe/ui';
import { Fragment, useEffect, useState, type ComponentProps } from 'react';
import { useMediaQuery } from '../useMediaQuery';
import { fieldsByKind, type FieldDefinition, type StringField } from '../data/fields';
import { policyLink, policyUrls } from '../data/policyUrls';
import { policySnapshot } from '../data/policyEndorsements';
import {
  discountValue,
  formatModifier,
  invoiceItemAmount,
  invoiceSubtotal,
} from '../data/invoiceAmounts';
import {
  defaultOptionValues,
  type InsuranceClassColors,
  type OptionValues,
} from '../data/optionValues';
import { ResourceDocuments } from './ResourceDocuments';
import { ContactCount, CustomerContacts, CustomerContactsTable } from './CustomerContacts';
import { LinkedInvoices } from './LinkedInvoices';
import { InvoicePayments } from './InvoicePayments';
import { InvoiceDiscountTip } from './InvoiceDiscountTip';
import { CancelRecordDialog } from './CancelRecordDialog';
import { ResourceAuditTrail } from './ResourceAuditTrail';
import type { AuditEvent } from '../data/model';
import { LinkedResource } from './LinkedResource';
import { InsuranceClassChip } from './InsuranceClassChip';
import { PolicyEndorsements } from './PolicyEndorsements';
import { PolicyEndorsementWarning } from './PolicyEndorsementWarning';
import { PolicyRenewalArrows, PolicyRenewalIndicator } from './PolicyRenewalIndicator';
import { PolicyRenewalHistory } from './PolicyRenewalHistory';
import { PolicyChangeDiff } from './PolicyChangeDiff';
import { PolicyEndorsementView } from './PolicyEndorsementView';
import { Records } from './Records';
import { ResourceTable } from './ResourceTable';
import { SecureQuoteDialog } from './SecureQuoteDialog';
import './RecordDetails.css';
import './RecordDetailsActions.css';
import './RecordActions.css';
import {
  DELETED_STATUS,
  endorsablePolicyFields,
  entityLabels,
  canCancelRecord,
  canCreateInvoice,
  formatDate,
  policyRenewalStatus,
  recordStatus,
  statusTone,
  type InsuranceRecord,
  type StoredDocument,
  type InvoiceItem,
} from '../data/model';

const updateDate = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'Asia/Kuala_Lumpur',
});

const deletedTime = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Kuala_Lumpur',
});

export function RecordDetails({
  record: storedRecord,
  records,
  optionValues = defaultOptionValues(),
  insuranceClassColors,
  onEdit,
  onRenew,
  onCreateEndorsement,
  onCreateInvoice,
  onCreatePayment,
  onCancelInvoice,
  onCancelQuote,
  onCancelResource,
  auditEvents = [],
  onSecure,
  onUpdateRecord,
  onDelete,
  onBack,
  onViewRecord,
  onAddDocuments,
  onRemoveDocument,
  onDownloadDocument,
  onDownloadAllDocuments,
}: {
  record: InsuranceRecord;
  records: InsuranceRecord[];
  optionValues?: OptionValues;
  insuranceClassColors?: InsuranceClassColors;
  onEdit: () => void;
  onRenew?: () => void;
  onCreateEndorsement?: () => void;
  onCreateInvoice?: (record: InsuranceRecord) => void;
  onCreatePayment?: (record: InsuranceRecord) => void;
  onCancelInvoice?: (record: InsuranceRecord) => boolean;
  onCancelQuote?: (record: InsuranceRecord) => boolean;
  onCancelResource?: (record: InsuranceRecord) => boolean;
  auditEvents?: AuditEvent[];
  onSecure?: (record: InsuranceRecord) => boolean;
  onUpdateRecord?: (record: InsuranceRecord) => boolean;
  onDelete: () => void;
  onBack: () => void;
  onViewRecord: (record: InsuranceRecord) => void;
  onAddDocuments?: (documents: StoredDocument[]) => boolean | void;
  onRemoveDocument: (id: string) => void;
  onDownloadDocument: (id: string) => void;
  onDownloadAllDocuments?: () => void;
}) {
  const snapshot =
    storedRecord.kind === 'policies' ? policySnapshot(storedRecord, records) : undefined;
  const record = snapshot?.policy ?? storedRecord;
  const mobile = useMediaQuery('(max-width: 800px)');
  const [actionsOpen, setActionsOpen] = useState(false);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 800px)');
    function closeActionsOnDesktop(event: MediaQueryListEvent) {
      if (!event.matches) setActionsOpen(false);
    }
    media.addEventListener('change', closeActionsOnDesktop);
    return () => media.removeEventListener('change', closeActionsOnDesktop);
  }, []);
  const [secureDialogOpen, setSecureDialogOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [copyNotice, setCopyNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const status = recordStatus(record, records);
  const isDeleted = status === DELETED_STATUS;
  const isSecured = Boolean(record.securedDate);
  const isCancelled = Boolean(record.cancellationDate);
  const lastUpdate = auditEvents
    .filter(
      (event) =>
        event.resourceId === record.id &&
        event.event !== 'Created' &&
        Number.isFinite(Date.parse(event.date)),
    )
    .reduce<AuditEvent | undefined>(
      (latest, event) =>
        !latest || Date.parse(event.date) > Date.parse(latest.date) ? event : latest,
      undefined,
    );
  const deletionEvent = auditEvents.find(
    (event) => event.resourceId === record.id && event.event === 'Deleted',
  );
  const dateOrder = [
    'issuingDate',
    'effectiveDate',
    'expiryDate',
    'securedDate',
    'cancellationDate',
  ];
  const dateFields = dateOrder.flatMap((key) =>
    fieldsByKind[record.kind].filter((field) => field.key === key && field.input === 'date'),
  );
  const dateRows: [string, string, string | undefined, StringField?][] = [
    ['Created', formatDate(record.createdDate), record.createdBy],
    [
      'Last Updated',
      lastUpdate ? updateDate.format(new Date(lastUpdate.date)) : '—',
      lastUpdate?.userId,
    ],
    ...dateFields.map((field): [string, string, string | undefined, StringField] => [
      field.label.replace(/ date$/i, ''),
      formatDate(record[field.key]),
      field.key === 'securedDate'
        ? record.securedBy
        : field.key === 'cancellationDate'
          ? record.cancelledBy
          : undefined,
      field.key,
    ]),
  ];
  if (['invoices', 'endorsements'].includes(record.kind) && record.cancellationDate) {
    dateRows.push(['Cancellation', formatDate(record.cancellationDate), record.cancelledBy]);
  }
  if (record.deletedDate)
    dateRows.push(['Deleted date', formatDate(record.deletedDate), undefined]);
  const deletedAt = record.deletedAt ? new Date(record.deletedAt) : undefined;
  const hasDeletedTime = deletedAt && Number.isFinite(deletedAt.getTime());
  dateRows.push([
    'Deleted at',
    hasDeletedTime ? deletedTime.format(deletedAt) : '—',
    deletionEvent?.userId,
  ]);
  const onCancelRecord =
    record.kind === 'quotes'
      ? onCancelQuote
      : record.kind === 'invoices'
        ? onCancelInvoice
        : ['policies', 'endorsements'].includes(record.kind)
          ? onCancelResource
          : undefined;

  function unsecureQuote() {
    if (!onSecure?.({ ...record, securedDate: undefined, securedBy: undefined })) {
      setActionError('The quote could not be saved in browser storage.');
      return;
    }
    setActionError('');
  }

  useEffect(() => {
    if (!copyNotice) return;
    const timeout = window.setTimeout(() => setCopyNotice(''), 3000);
    return () => window.clearTimeout(timeout);
  }, [copyNotice]);

  async function copyReference() {
    try {
      await navigator.clipboard.writeText(record.reference);
      setCopyNotice('Copied to clipboard');
    } catch {
      setCopyNotice('Could not copy reference ID.');
    }
  }

  function fieldWarning(key: StringField, label: string) {
    const field = endorsablePolicyFields.find((item) => item === key);
    return field ? (
      <PolicyEndorsementWarning
        label={label}
        endorsements={snapshot?.upcomingByField[field]}
        records={records}
      />
    ) : null;
  }

  function renderDetailField(field: FieldDefinition) {
    const value = record[field.key];
    const isPolicyRenewable = record.kind === 'policies' && field.key === 'renewable';
    const display = isPolicyRenewable ? (
      <PolicyRenewalIndicator status={policyRenewalStatus(record, records)} />
    ) : field.relationship ? (
      <LinkedResource
        id={value}
        kind={field.relationship}
        records={records}
        onView={onViewRecord}
        showId={field.relationship !== 'customers'}
      />
    ) : field.key === 'insuranceClass' ? (
      <InsuranceClassChip value={value} colors={insuranceClassColors} />
    ) : field.input === 'date' ? (
      formatDate(value)
    ) : (
      value || '—'
    );
    return (
      <Fragment key={field.key}>
        <dt>
          {field.label}
          {fieldWarning(field.key, field.label)}
        </dt>
        <dd>{display}</dd>
      </Fragment>
    );
  }

  const documentsSection = ['customers', 'quotes', 'policies', 'invoices', 'endorsements'].includes(
    record.kind,
  ) && (
    <section className="section-heading">
      <ResourceDocuments
        headingLevel="h3"
        categories={optionValues.documentCategory}
        documents={record.documents ?? []}
        creators={records.filter((item) => item.kind === 'users')}
        onAdd={isDeleted ? undefined : onAddDocuments}
        onRemove={onRemoveDocument}
        onDownload={onDownloadDocument}
        onDownloadAll={onDownloadAllDocuments}
      />
      <p>Files are stored in this browser.</p>
    </section>
  );
  const auditTrail = (
    <ResourceAuditTrail
      headingLevel="h3"
      events={auditEvents.filter((event) => event.resourceId === record.id)}
      records={records}
      onViewRecord={onViewRecord}
    />
  );

  const editButton = (
    <RecordActionButton
      className="q-button q-primary record-edit-button"
      type="button"
      aria-label={`Edit ${record.name}`}
      data-tooltip="Edit"
      onClick={onEdit}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M11 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6" />
        <path d="m10 14 1-4 8-8 4 4-8 8-5 1Z" fill="currentColor" stroke="none" />
      </svg>
      <span>Edit</span>
    </RecordActionButton>
  );
  const deleteButton = (
    <RecordActionButton
      className="q-button record-delete-button"
      type="button"
      aria-label={`Delete ${record.name}`}
      aria-haspopup="dialog"
      data-tooltip="Delete"
      onClick={onDelete}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 6h18M9 6V4h6v2M6 6l1 14h10l1-14M10 10v6M14 10v6" />
      </svg>
      <span>Delete</span>
    </RecordActionButton>
  );
  const actionButtons = (desktop = false) => (
    <div className="record-details-actions">
      {desktop ? deleteButton : editButton}

      {onCancelRecord && (
        <RecordActionButton
          className="q-button"
          type="button"
          aria-label={`Cancel ${entityLabels[record.kind].singular.toLowerCase()}`}
          aria-haspopup="dialog"
          data-tooltip={`Cancel ${entityLabels[record.kind].singular.toLowerCase()}`}
          disabled={!canCancelRecord(record)}
          onClick={() => setCancelDialogOpen(true)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="m6 6 12 12" />
          </svg>
          <span>Cancel {entityLabels[record.kind].singular.toLowerCase()}</span>
        </RecordActionButton>
      )}
      {record.kind === 'quotes' && onSecure && (
        <RecordActionButton
          className="q-button record-secure-button"
          type="button"
          aria-label={isSecured && !isCancelled ? 'Unsecure quote' : 'Secure quote'}
          aria-haspopup={isSecured ? undefined : 'dialog'}
          data-tooltip={isSecured && !isCancelled ? 'Unsecure quote' : 'Secure quote'}
          disabled={isCancelled || (!isSecured && status === 'Paid')}
          onClick={isSecured ? unsecureQuote : () => setSecureDialogOpen(true)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="4" y="10" width="16" height="11" rx="2" />
            <path
              d={
                isSecured && !isCancelled
                  ? 'M8 10V7a4 4 0 0 1 7.5-2m-3.5 10v2'
                  : 'M8 10V7a4 4 0 0 1 8 0v3m-4 5v2'
              }
            />
          </svg>
          <span>{isSecured && !isCancelled ? 'Unsecure quote' : 'Secure quote'}</span>
        </RecordActionButton>
      )}
      {onCreateInvoice && canCreateInvoice(record, records) && (
        <RecordActionButton
          className="q-button q-primary record-invoice-button"
          type="button"
          aria-label="Create invoice"
          data-tooltip="Create invoice"
          onClick={() => onCreateInvoice(record)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M13 4H4v15m14-7v7a3 3 0 0 1-6 0v-2H1v2a3 3 0 0 0 3 3h11" />
            <path d="M7 9h4m-4 4h6" />
            <circle cx="18" cy="6" r="5" />
            <path d="M19.5 4.5c-.5-1-3-1-3 1 0 1.5 3 1 3 2.5 0 1.5-2.5 1.5-3 0M18 3v1m0 5v1" />
          </svg>
          <span>Create invoice</span>
        </RecordActionButton>
      )}
      {record.kind === 'policies' && onCreateEndorsement && (
        <RecordActionButton
          className="q-button record-endorsement-button"
          type="button"
          aria-label="Create endorsement"
          data-tooltip="Create endorsement"
          onClick={onCreateEndorsement}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z" />
          </svg>
          <span>Create endorsement</span>
        </RecordActionButton>
      )}
      {record.kind === 'policies' &&
        policyRenewalStatus(record, records) === 'Renewable' &&
        onRenew && (
          <RecordActionButton
            className="q-button"
            type="button"
            aria-label="Renew"
            data-tooltip="Renew"
            onClick={onRenew}
          >
            <PolicyRenewalArrows />
            <span>Renew</span>
          </RecordActionButton>
        )}

      {desktop ? editButton : deleteButton}
    </div>
  );

  return (
    <section className="screen record-details-screen">
      <div className="record-details-header">
        <div className="record-back-row">
          <button className="q-link-button back-link" type="button" onClick={onBack}>
            ← {entityLabels[record.kind].plural}
          </button>
          <div className="record-back-actions">
            {status && <StatusBadge label={status} tone={statusTone(status)} />}
            {!isDeleted && (
              <button
                className="record-action-trigger"
                type="button"
                aria-label="Record actions"
                aria-haspopup="dialog"
                onClick={() => setActionsOpen(true)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="5" cy="12" r="1.5" fill="currentColor" />
                  <circle cx="12" cy="12" r="1.5" fill="currentColor" />
                  <circle cx="19" cy="12" r="1.5" fill="currentColor" />
                </svg>
              </button>
            )}
          </div>
        </div>
        <div className="screen-heading">
          <div>
            <div className="record-reference">
              <span className="eyebrow">{record.reference}</span>
              <button
                className="q-button record-reference-copy"
                type="button"
                aria-label="Copy reference ID"
                title="Copy reference ID"
                onClick={() => void copyReference()}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="8" y="8" width="12" height="13" rx="2" />
                  <path d="M16 8V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h2" />
                </svg>
              </button>
            </div>
            <div className="policy-detail-field-heading">
              <h1>{record.name}</h1>
              {fieldWarning('name', 'Name')}
            </div>
          </div>
          {!isDeleted && (
            <div className="heading-actions desktop-record-actions">{actionButtons(true)}</div>
          )}
        </div>
      </div>

      {!isDeleted && (
        <Dialog
          open={actionsOpen && mobile}
          onOpenChange={setActionsOpen}
          title="Record actions"
          variant="action"
        >
          {actionButtons()}
        </Dialog>
      )}
      <span className={copyNotice ? 'record-copy-status' : 'q-sr-only'} role="status">
        {copyNotice}
      </span>
      {actionError && (
        <div className="q-error" role="alert">
          {actionError}
        </div>
      )}
      <div className="resource-details-layout">
        <dl className="q-surface detail-grid">
          {fieldsByKind[record.kind]
            .filter(
              (field) =>
                !['status', 'name', 'reference', 'createdBy', 'securedBy', 'rootPolicyId'].includes(
                  field.key,
                ) && field.input !== 'date',
            )
            .map((field) => {
              const isDescription = ['description', 'description2'].includes(field.key);
              const isPolicyDescription = record.kind === 'policies' && isDescription;
              return (
                <Fragment key={field.key}>
                  <div
                    className={
                      isPolicyDescription
                        ? 'policy-detail-description'
                        : isDescription
                          ? 'resource-detail-description'
                          : undefined
                    }
                  >
                    {renderDetailField(field)}
                  </div>
                  {isPolicyDescription && field.key === 'description' && (
                    <div className="policy-detail-urls">
                      <dt>URLs</dt>
                      <dd>
                        {policyUrls(record).length ? (
                          <ol className="policy-url-list">
                            {policyUrls(record).map((url, index) => {
                              const link = policyLink(url);
                              return (
                                <li key={index}>
                                  {link ? (
                                    <a href={link} target="_blank" rel="noreferrer">
                                      {url}
                                    </a>
                                  ) : (
                                    url
                                  )}
                                </li>
                              );
                            })}
                          </ol>
                        ) : (
                          '—'
                        )}
                      </dd>
                    </div>
                  )}
                </Fragment>
              );
            })}
          {record.kind === 'invoices' && (
            <div>
              <dt>Total (MYR)</dt>
              <dd>{(record.amount ?? 0).toFixed(2)}</dd>
            </div>
          )}
          {record.kind === 'customers' && (
            <div className="customer-detail-contacts">
              <dt className="contact-heading">
                Contacts
                <ContactCount count={record.contacts?.length ?? 0} />
              </dt>
              <dd>
                {!isDeleted && onUpdateRecord ? (
                  <CustomerContacts
                    contacts={record.contacts ?? []}
                    showHeading={false}
                    onChange={(contacts) => onUpdateRecord({ ...record, contacts })}
                  />
                ) : (
                  <CustomerContactsTable contacts={record.contacts ?? []} />
                )}
              </dd>
            </div>
          )}
          {['invoices', 'endorsements'].includes(record.kind) && record.cancellationDate && (
            <>
              <div>
                <dt>Cancellation remarks</dt>
                <dd>{record.cancellationRemarks || '—'}</dd>
              </div>
            </>
          )}
        </dl>
        <div className="q-surface resource-dates">
          <table aria-label={`${entityLabels[record.kind].singular} dates`}>
            <tbody>
              {dateRows.map(([label, date, userId, field]) => (
                <tr key={label}>
                  <th scope="row">
                    {label}
                    {field && fieldWarning(field, label)}
                  </th>
                  <td>
                    {date !== '—' &&
                    userId &&
                    records.some((item) => item.kind === 'users' && item.id === userId) ? (
                      <div className="resource-date-value">
                        {label === 'Deleted at' && hasDeletedTime ? (
                          <time dateTime={record.deletedAt}>{date}</time>
                        ) : (
                          <span>{date}</span>
                        )}
                        <LinkedResource
                          id={userId}
                          kind="users"
                          records={records}
                          onView={onViewRecord}
                        />
                      </div>
                    ) : label === 'Deleted at' && hasDeletedTime ? (
                      <time dateTime={record.deletedAt}>{date}</time>
                    ) : (
                      date
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {record.items && (
        <section className="section-heading">
          <h2>Invoice items</h2>
          <InvoiceItemTable items={record.items} records={records} onViewRecord={onViewRecord} />
        </section>
      )}
      {record.kind === 'endorsements' && (
        <section className="section-heading">
          <h2>Policy information</h2>
          {records.find((item) => item.kind === 'policies' && item.id === record.policyId) ? (
            <PolicyEndorsementView
              policy={records.find(
                (item) => item.kind === 'policies' && item.id === record.policyId,
              )!}
              endorsement={record}
              records={records}
            />
          ) : (
            <>
              <p>Linked policy not found.</p>
              <PolicyChangeDiff changes={record.change} records={records} />
            </>
          )}
        </section>
      )}
      {['policies', 'quotes', 'endorsements', 'customers', 'invoices'].includes(record.kind) && (
        <details
          className={
            record.kind === 'policies'
              ? 'resource-section policy-linked-section'
              : 'resource-section'
          }
          open
        >
          <summary>
            <h2>Linked Resource</h2>
          </summary>
          <div className="resource-section-slide">
            <div
              className={
                record.kind === 'policies'
                  ? 'resource-section-content policy-linked-tables'
                  : 'resource-section-content'
              }
            >
              {record.kind === 'policies' && (
                <PolicyRenewalHistory
                  policy={record}
                  records={records}
                  onViewRecord={onViewRecord}
                />
              )}
              {record.kind === 'policies' && (
                <PolicyEndorsements
                  headingLevel="h3"
                  policyId={record.id}
                  records={records}
                  onViewRecord={onViewRecord}
                  onCreateInvoice={isDeleted ? undefined : onCreateInvoice}
                />
              )}
              {['policies', 'quotes', 'endorsements'].includes(record.kind) && (
                <LinkedInvoices
                  headingLevel="h3"
                  record={record}
                  records={records}
                  onViewRecord={onViewRecord}
                />
              )}
              {record.kind === 'invoices' && (
                <InvoicePayments
                  headingLevel="h3"
                  invoice={record}
                  records={records}
                  onCreate={
                    !isDeleted && onCreatePayment ? () => onCreatePayment(record) : undefined
                  }
                />
              )}
              {record.kind === 'customers' &&
                (['policies', 'quotes', 'invoices', 'endorsements'] as const).map((kind) => (
                  <Records
                    key={kind}
                    headingLevel="h3"
                    kind={kind}
                    records={records}
                    optionValues={optionValues}
                    insuranceClassColors={insuranceClassColors}
                    customerId={record.id}
                    onView={onViewRecord}
                    onCreateInvoice={onCreateInvoice}
                    onCreatePayment={onCreatePayment}
                    onSecure={onSecure}
                  />
                ))}
            </div>
          </div>
        </details>
      )}
      <details className="resource-section" open>
        <summary>
          <h2>Appendix</h2>
        </summary>
        <div className="resource-section-slide">
          <div className="resource-section-content resource-appendix">
            {documentsSection}
            {auditTrail}
          </div>
        </div>
      </details>
      {secureDialogOpen && onSecure && record.kind === 'quotes' && (
        <SecureQuoteDialog
          quote={record}
          records={records}
          onSecure={onSecure}
          onClose={() => setSecureDialogOpen(false)}
        />
      )}
      {cancelDialogOpen && onCancelRecord && (
        <CancelRecordDialog
          record={record}
          onCancel={onCancelRecord}
          onClose={() => setCancelDialogOpen(false)}
        />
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
    'modifier',
    'total',
  ]);
  const subtotal = invoiceSubtotal(items);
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
            {item.type === 'DISCOUNTS' && <InvoiceDiscountTip />}
            {linked?.reference && <small className="cell-sub">{value(linked.reference)}</small>}
            <small className="cell-sub">
              <strong>{value(linked?.id ?? item.id)}</strong>
            </small>
          </>
        );
      },
    },
    { key: 'type', label: 'Type', render: (item) => item.type },
    {
      key: 'quantity',
      label: 'Quantity',
      render: (item) => (item.type === 'DISCOUNTS' ? 1 : item.quantity),
    },
    {
      key: 'unitPrice',
      label: 'Unit price (MYR)',
      align: 'right',
      render: (item) =>
        item.type === 'DISCOUNTS'
          ? invoiceItemAmount(item, subtotal).toFixed(2)
          : item.unitPrice.toFixed(2),
    },
    {
      key: 'modifier',
      label: 'Modifier',
      render: (item) =>
        item.type === 'DISCOUNTS'
          ? formatModifier(item.discountType, discountValue(item))
          : formatModifier(item.modifierType, item.modifierValue),
    },
    {
      key: 'total',
      label: 'Total (MYR)',
      align: 'right',
      render: (item) => invoiceItemAmount(item, subtotal).toFixed(2),
    },
  ];
  return (
    <ResourceTable
      preferenceKey="invoice-items"
      rows={items}
      columns={columns}
      rowKey={(item) => item.id}
      visibleKeys={visibleKeys}
      onVisibleKeysChange={setVisibleKeys}
      emptyMessage="No invoice items."
    />
  );
}

function RecordActionButton({
  onClick,
  ...props
}: Omit<ComponentProps<'button'>, 'onClick'> & { onClick: () => void }) {
  const dismissDialog = useDialogDismiss();
  return <button {...props} onClick={() => dismissDialog(onClick)} />;
}
