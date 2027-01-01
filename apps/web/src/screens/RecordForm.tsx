import {
  ChipColorSelect,
  DatePicker,
  Dialog,
  isChipColor,
  Select,
  SubmissionForm,
  type SelectOption,
} from '@qbe/ui';
import { Fragment, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { ulid } from 'ulid';
import { newCustomerValue, resolveCustomerLink } from '../data/customerDraft';
import { useCurrentUser } from '../data/CurrentUserContext';
import { isMockUserId } from '../data/currentUser';
import { DIRECTORY_REFERENCE_MAX_LENGTH, isDirectoryKind } from '../data/directoryReferences';
import { linkedPendingRecords } from '../data/invoiceDraft';
import {
  discountValue,
  hasMultiplePercentageDiscounts,
  invoiceItemAmount,
  invoiceSubtotal,
  invoiceTotal,
  isCompleteInvoiceItem,
} from '../data/invoiceAmounts';
import {
  fieldsByKind,
  pairDirectoryFields,
  type FieldDefinition,
  type StringField,
} from '../data/fields';
import { policyUrls } from '../data/policyUrls';
import { referenceExists } from '../data/referenceValidation';
import {
  DEMO_DATE,
  DEFAULT_POLICY_RENEWABILITY,
  entityLabels,
  invoiceItemKinds,
  invoiceTypeFor,
  type EntityKind,
  type InsuranceRecord,
  type InvoiceItem,
  type ValueType,
} from '../data/model';
import type { InsuranceClassColors, OptionValues } from '../data/optionValues';
import { CustomerField, useCustomerDraft } from './CustomerField';
import { CustomerContacts } from './CustomerContacts';
import { InvoiceDiscountTip } from './InvoiceDiscountTip';
import { ResourceDocuments } from './ResourceDocuments';
import { PolicyFormFields, policyFieldsInOrder } from './PolicyFormFields';
import { PolicyUrlFields } from './PolicyUrlFields';
import { NewEndorsement } from './EndorsementForm';
import { relationshipOptions } from './relationshipOptions';
import { selectionOptionRenderer } from './SelectionChip';
import './PolicyForm.css';

interface RecordFormProps {
  kind: EntityKind;
  record?: InsuranceRecord;
  renewalOf?: InsuranceRecord;
  invoiceFor?: InsuranceRecord;
  records: InsuranceRecord[];
  optionValues: OptionValues;
  insuranceClassColors?: InsuranceClassColors;
  embedded?: boolean;
  onSave: (
    record: InsuranceRecord,
    customer?: InsuranceRecord,
    related?: InsuranceRecord[],
  ) => void;
  onCancel: () => void;
}

const quoteFormOrder: StringField[] = [
  'name',
  'reference',
  'description',
  'supplierId',
  'companyId',
  'customerId',
  'expiryDate',
];

const quoteSectionHeadings: Partial<Record<StringField, string>> = {
  name: 'Quote details',
  supplierId: 'Relationships',
  expiryDate: 'Dates',
};

const quoteFormFields = fieldsByKind.quotes
  .filter((field) => quoteFormOrder.includes(field.key))
  .sort((first, second) => quoteFormOrder.indexOf(first.key) - quoteFormOrder.indexOf(second.key));

const invoiceFormOrder: StringField[] = [
  'companyId',
  'customerId',
  'name',
  'reference',
  'description',
  'description2',
  'issuingDate',
  'expiryDate',
];

const invoiceSectionHeadings: Partial<Record<StringField, string>> = {
  companyId: 'Relationships',
  name: 'Invoice details',
  issuingDate: 'Dates',
};

const invoiceFormFields = invoiceFormOrder.map((key) =>
  fieldsByKind.invoices.find((field) => field.key === key)!,
);

function newRecord(kind: EntityKind, creatorId: string): InsuranceRecord {
  return {
    id: ulid(),
    kind,
    name: '',
    reference: '',
    ...(['users', 'companies', 'suppliers'].includes(kind) ? { status: 'Active' } : {}),
    createdDate: DEMO_DATE,
    createdBy: creatorId,
    ...(kind === 'policies' ? { renewable: DEFAULT_POLICY_RENEWABILITY } : {}),
    ...(kind === 'invoices' ? { items: [], issuingDate: DEMO_DATE } : {}),
  };
}

function renewalFields(parent: InsuranceRecord): Partial<InsuranceRecord> {
  const suffix = parent.rootPolicyId ? /-(\d{2})$/.exec(parent.reference) : null;
  const expiry = parent.expiryDate ? Date.parse(parent.expiryDate + 'T00:00:00Z') : NaN;
  return {
    reference: suffix
      ? parent.reference.slice(0, -suffix[0].length) +
        '-' +
        String(Number(suffix[1]) + 1).padStart(2, '0')
      : parent.reference + '-01',
    rootPolicyId: parent.rootPolicyId || parent.id,
    effectiveDate: Number.isFinite(expiry)
      ? new Date(expiry + 86400000).toISOString().slice(0, 10)
      : '',
    insuranceClass: parent.insuranceClass,
    customerId: parent.customerId,
    companyId: parent.companyId,
    supplierId: parent.supplierId,
  };
}

function invoiceFields(
  source: InsuranceRecord,
  records: InsuranceRecord[],
): Partial<InsuranceRecord> {
  const type = invoiceTypeFor(source);
  if (!type) return {};
  const policy =
    source.kind === 'endorsements'
      ? records.find((record) => record.kind === 'policies' && record.id === source.policyId)
      : source;
  return {
    customerId: policy?.customerId,
    companyId: policy?.companyId,
    name: records.find((record) => record.id === policy?.customerId)?.name ?? '',
    items: [
      {
        id: crypto.randomUUID(),
        type,
        referenceId: source.id,
        description: source.name,
        quantity: 1,
        unitPrice: 0,
      },
    ],
  };
}

function optionsFor(
  field: FieldDefinition,
  records: InsuranceRecord[],
  optionValues: OptionValues,
  existingValue?: string,
): SelectOption[] {
  if (field.relationship) {
    return relationshipOptions(records, field.relationship);
  }
  const values = field.optionKey ? optionValues[field.optionKey] : (field.options ?? []);
  const available =
    (!field.options || field.key === 'state') && existingValue && !values.includes(existingValue)
      ? [...values, existingValue]
      : values;
  return available.map((value) => ({
    value,
    label: value,
  }));
}

export function RecordForm({
  kind,
  record,
  renewalOf,
  invoiceFor,
  records,
  optionValues,
  insuranceClassColors,
  embedded = false,
  onSave,
  onCancel,
}: RecordFormProps) {
  const nameId = useId();
  const currentUser = useCurrentUser();
  const [values, setValues] = useState<InsuranceRecord>(() =>
    record
      ? {
          ...structuredClone(record),
          ...(record.kind === 'policies'
            ? {
                renewable: record.renewable?.trim()
                  ? record.renewable
                  : DEFAULT_POLICY_RENEWABILITY,
                urls: policyUrls(record),
              }
            : {}),
          ...(record.items
            ? {
                items: record.items.map((item) => ({
                  ...item,
                  type: item.type === 'RENEWAL' ? 'POLICY' : item.type,
                })),
              }
            : {}),
        }
      : {
          ...newRecord(kind, currentUser.id),
          ...(kind === 'policies' ? { urls: [] } : {}),
          ...(kind === 'policies' && renewalOf ? renewalFields(renewalOf) : {}),
          ...(kind === 'invoices' && invoiceFor ? invoiceFields(invoiceFor, records) : {}),
        },
  );
  const [errors, setErrors] = useState<Partial<Record<keyof InsuranceRecord, string>>>({});
  const [documentsReading, setDocumentsReading] = useState(false);
  const [pendingRecords, setPendingRecords] = useState<InsuranceRecord[]>([]);
  const customer = useCustomerDraft();
  const isQuoteCreation = kind === 'quotes' && !record;
  const isInvoiceCreation = kind === 'invoices' && !record;
  const hasSections = kind === 'policies' || isQuoteCreation || isInvoiceCreation;
  const formFields =
    kind === 'policies'
      ? policyFieldsInOrder()
      : isQuoteCreation
        ? quoteFormFields
        : isInvoiceCreation
          ? invoiceFormFields
          : kind === 'quotes'
            ? pairDirectoryFields(fieldsByKind[kind])
            : fieldsByKind[kind];
  const fields = formFields.filter((field) => {
    if (field.readOnly) return false;
    if (kind === 'policies' && field.key === 'cancellationDate') return false;
    if (['invoices', 'endorsements'].includes(kind) && field.key === 'cancellationDate')
      return false;
    if (kind === 'quotes' && ['securedDate', 'securedBy', 'cancellationDate'].includes(field.key)) {
      return false;
    }
    const isHiddenMetadata =
      (kind === 'policies' && ['createdBy', 'createdDate'].includes(field.key)) ||
      (kind === 'invoices' && field.key === 'createdDate');
    return !isHiddenMetadata && (record || field.key !== 'createdBy');
  });

  function updateField(key: StringField, value: string, customerName?: string) {
    setValues((previous) => {
      const next = { ...previous, [key]: value };
      if (key === 'customerId' && kind === 'invoices' && !previous.name.trim()) {
        next.name = customerName ?? records.find((item) => item.id === value)?.name ?? '';
      }
      if (key === 'customerId' && kind === 'quotes' && record) {
        const previousName =
          previous.customerId === newCustomerValue
            ? customer.draft?.name
            : records.find((item) => item.id === previous.customerId)?.name;
        if (!previous.insured || previous.insured === previousName) {
          next.insured = customerName ?? records.find((item) => item.id === value)?.name ?? '';
        }
      }
      return next;
    });
    setErrors((previous) => ({
      ...previous,
      [key]: undefined,
      ...(kind === 'invoices' && key === 'customerId' ? { name: undefined } : {}),
    }));
  }

  function submit(next: InsuranceRecord) {
    if (documentsReading) return;
    const nextErrors: Partial<Record<keyof InsuranceRecord, string>> = {};
    if (customer.editing) nextErrors.customerId = 'Finish or close the customer form.';
    fields.forEach((field) => {
      if (field.required && !next[field.key]?.trim())
        nextErrors[field.key] = field.label + ' is required.';
    });
    const referenceChanged = next.reference.trim() !== record?.reference.trim();
    if (
      isDirectoryKind(kind) &&
      referenceChanged &&
      next.reference.trim().length > DIRECTORY_REFERENCE_MAX_LENGTH
    ) {
      nextErrors.reference =
        'Reference ID must be at most ' + DIRECTORY_REFERENCE_MAX_LENGTH + ' characters.';
    }
    if (referenceExists(records, next)) {
      nextErrors.reference =
        kind === 'policies'
          ? 'Reference ID already exists for another policy.'
          : kind === 'quotes'
            ? 'Quote number already exists.'
            : 'Reference ID already exists for this record type.';
    }
    if (next.expiryDate && next.effectiveDate && next.expiryDate < next.effectiveDate) {
      nextErrors.expiryDate = 'Expiry must be on or after the effective date.';
    }
    if (kind === 'invoices') {
      if (next.issuingDate && next.issuingDate > DEMO_DATE)
        nextErrors.issuingDate = 'Issuing date cannot be in the future.';
      if (next.items?.some((item) => !isCompleteInvoiceItem(item)))
        nextErrors.items = 'Complete the linked record or discount value for each invoice item.';
      if (hasMultiplePercentageDiscounts(next.items ?? []))
        nextErrors.items = 'Only one percentage discount is allowed per invoice.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    const amount = invoiceTotal(next.items ?? []);
    const link = resolveCustomerLink(next.customerId, customer.draft, currentUser.id);
    onSave(
      {
        ...next,
        ...(link.customer ? { customerId: link.customerId } : {}),
        name: next.name.trim(),
        reference: next.reference.trim(),
        ...(kind === 'policies'
          ? {
              urls: policyUrls(next)
                .map((url) => url.trim())
                .filter(Boolean),
              url1: undefined,
              url2: undefined,
            }
          : {}),
        ...(kind === 'invoices' ? { amount } : {}),
      },
      link.customer,
      linkedPendingRecords(next.items ?? [], pendingRecords),
    );
  }

  function renderField(field: FieldDefinition) {
    const fieldLabel =
      isQuoteCreation && field.key === 'companyId' ? entityLabels.companies.singular : field.label;
    const label = fieldLabel + (field.required ? ' *' : '');
    const value = values[field.key] ?? '';
    const heading = isQuoteCreation
      ? quoteSectionHeadings[field.key]
      : isInvoiceCreation
        ? invoiceSectionHeadings[field.key]
        : undefined;
    return (
      <Fragment key={field.key}>
        {heading && <h3 className="policy-form-heading">{heading}</h3>}
        <div
          data-field={hasSections || kind === 'quotes' ? field.key : undefined}
          className={
            field.key === 'customerId' && customer.editing
              ? 'form-field customer-field-open'
              : 'form-field'
          }
        >
          {(kind === 'companies' || kind === 'suppliers') && field.key === 'name' ? (
            <div className="q-field">
              <label htmlFor={nameId}>{label}</label>
              <div className="directory-name-field">
                <ChipColorSelect
                  label="Chip color"
                  variant={kind === 'companies' ? 'solid' : 'outline'}
                  value={
                    isChipColor(values.chipColor)
                      ? values.chipColor
                      : kind === 'companies'
                        ? 'blue'
                        : 'green'
                  }
                  onChange={(chipColor) => setValues((previous) => ({ ...previous, chipColor }))}
                />
                <input
                  id={nameId}
                  value={value}
                  onChange={(event) => updateField(field.key, event.target.value)}
                />
              </div>
            </div>
          ) : field.key === 'renewable' ? (
            <label className="policy-checkbox">
              <input
                type="checkbox"
                checked={value === 'Renewable'}
                onChange={(event) =>
                  updateField(field.key, event.target.checked ? 'Renewable' : 'Non-renewable')
                }
              />
              <span>Renewable</span>
            </label>
          ) : field.key === 'customerId' ? (
            <CustomerField
              records={records}
              value={value}
              state={customer}
              onChange={(id, name) => updateField('customerId', id, name)}
            />
          ) : field.input === 'date' ? (
            <DatePicker
              label={label}
              value={value || null}
              onChange={(date) => updateField(field.key, date ?? '')}
            />
          ) : field.input === 'select' || field.input === 'relationship' ? (
            <Select
              label={label}
              options={optionsFor(
                field,
                records,
                optionValues,
                record?.[field.key] ?? renewalOf?.[field.key],
              )}
              value={value || null}
              searchable={Boolean(field.relationship) || field.key === 'state'}
              linked={Boolean(field.relationship)}
              display={field.display}
              renderOption={selectionOptionRenderer(field.key, records, insuranceClassColors)}
              onChange={(selected) => updateField(field.key, selected ?? '')}
            />
          ) : (
            <label className="q-field">
              <span>{label}</span>
              {field.input === 'textarea' ? (
                <textarea
                  rows={3}
                  value={value}
                  onChange={(event) => updateField(field.key, event.target.value)}
                />
              ) : (
                <input
                  value={value}
                  maxLength={
                    field.key === 'reference' && isDirectoryKind(kind)
                      ? DIRECTORY_REFERENCE_MAX_LENGTH
                      : undefined
                  }
                  readOnly={
                    !!record &&
                    isMockUserId(record.id) &&
                    (field.key === 'name' || field.key === 'alias')
                  }
                  onChange={(event) => updateField(field.key, event.target.value)}
                />
              )}
            </label>
          )}
          {errors[field.key] && (
            <span className="field-error" role="alert">
              {errors[field.key]}
            </span>
          )}
        </div>
      </Fragment>
    );
  }

  return (
    <SubmissionForm
      title={(record ? 'Edit ' : 'New ') + entityLabels[kind].singular.toLowerCase()}
      embedded={embedded}
      values={values}
      errors={errors}
      onChange={setValues}
      onSubmit={submit}
      onCancel={onCancel}
    >
      <div
        className={
          isQuoteCreation
            ? 'form-grid policy-form-grid quote-form-grid'
            : isInvoiceCreation
              ? 'form-grid policy-form-grid invoice-form-grid'
              : hasSections
                ? 'form-grid policy-form-grid'
                : kind === 'quotes'
                  ? 'form-grid policy-form-grid quote-form-grid'
                  : 'form-grid'
        }
      >
        {kind === 'policies' ? (
          <PolicyFormFields
            fields={fields}
            renderField={renderField}
            urls={
              <PolicyUrlFields
                urls={policyUrls(values)}
                onChange={(urls) => setValues((previous) => ({ ...previous, urls }))}
              />
            }
          />
        ) : (
          fields.map(renderField)
        )}
        {kind === 'customers' && (
          <div className="customer-contacts-field">
            <CustomerContacts
              contacts={values.contacts}
              onChange={(contacts) => setValues((previous) => ({ ...previous, contacts }))}
            />
          </div>
        )}
        {(kind === 'policies' || isQuoteCreation) && (
          <ResourceDocuments
            documents={values.documents ?? []}
            categories={optionValues.documentCategory}
            creators={records.filter((record) => record.kind === 'users')}
            onReadingChange={setDocumentsReading}
            onAdd={(documents) =>
              setValues((previous) => ({
                ...previous,
                documents: [...(previous.documents ?? []), ...documents],
              }))
            }
            onRemove={(id) =>
              setValues((previous) => ({
                ...previous,
                documents: previous.documents?.filter((document) => document.id !== id),
              }))
            }
          />
        )}
      </div>
      {kind === 'invoices' && (
        <InvoiceItems
          items={values.items ?? []}
          records={[...records, ...pendingRecords]}
          pendingRecords={pendingRecords}
          optionValues={optionValues}
          insuranceClassColors={insuranceClassColors}
          onCreate={(record, customer) =>
            setPendingRecords((previous) => [...previous, record, ...(customer ? [customer] : [])])
          }
          error={errors.items}
          onChange={(items) => {
            setValues((previous) => ({ ...previous, items }));
            setErrors((previous) => ({ ...previous, items: undefined }));
          }}
        />
      )}
    </SubmissionForm>
  );
}

const itemTypes: InvoiceItem['type'][] = ['QUOTE', 'POLICY', 'ENDORSEMENT', 'DISCOUNTS'];
const valueTypes: ValueType[] = ['FLAT', 'PERCENTAGE'];
const createResourceValue = 'create-new-resource';

function InvoiceValueField({
  label,
  rowNumber,
  type,
  value,
  disablePercentage = false,
  onChange,
}: {
  label: 'Modifier' | 'Discount';
  rowNumber: number;
  type: ValueType;
  value?: number;
  disablePercentage?: boolean;
  onChange: (changes: { type?: ValueType; value?: number }) => void;
}) {
  return (
    <div className="invoice-value-field">
      <span>
        {label}
        {label === 'Discount' && <InvoiceDiscountTip />}
      </span>
      <select
        aria-label={label + ' type for item ' + rowNumber}
        value={type}
        onChange={(event) => onChange({ type: event.target.value as ValueType })}
      >
        {valueTypes.map((option) => (
          <option key={option} disabled={option === 'PERCENTAGE' && disablePercentage}>
            {option}
          </option>
        ))}
      </select>
      <input
        type="number"
        step="any"
        aria-label={label + ' value for item ' + rowNumber}
        placeholder="Nominal value"
        value={value ?? ''}
        onChange={(event) =>
          onChange({ value: event.target.value === '' ? undefined : Number(event.target.value) })
        }
      />
    </div>
  );
}

function formatInvoiceAmount(amount: number) {
  return amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function InvoiceItemRow({
  item,
  index,
  records,
  pendingRecords,
  optionValues,
  insuranceClassColors,
  onCreate,
  autoFocus,
  subtotal,
  disablePercentage,
  onChange,
  onRemove,
}: {
  item: InvoiceItem;
  index: number;
  records: InsuranceRecord[];
  pendingRecords: InsuranceRecord[];
  optionValues: OptionValues;
  insuranceClassColors?: InsuranceClassColors;
  onCreate: (record: InsuranceRecord, customer?: InsuranceRecord) => void;
  autoFocus: boolean;
  subtotal: number;
  disablePercentage: boolean;
  onChange: (changes: Partial<InvoiceItem>) => void;
  onRemove: () => void;
}) {
  const [priceDraft, setPriceDraft] = useState<string | null>(null);
  const [creating, setCreating] = useState<EntityKind | null>(null);
  const kind = invoiceItemKinds[item.type];
  const rowNumber = index + 1;
  return (
    <tr className={isCompleteInvoiceItem(item) ? 'invoice-item' : 'invoice-item invoice-ghost'}>
      <td className="invoice-number">
        <button
          className="invoice-remove"
          type="button"
          aria-label={'Remove item ' + rowNumber}
          onClick={onRemove}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6" />
          </svg>
        </button>
        <span className="invoice-cell-label" aria-hidden="true">
          No.
        </span>
        {rowNumber}
      </td>
      <td>
        <span className="invoice-cell-label" aria-hidden="true">
          Type
        </span>
        <label className="invoice-type">
          <span className="q-sr-only">{'Type for item ' + rowNumber}</span>
          <select
            value={item.type}
            onChange={(event) =>
              onChange({
                type: event.target.value as InvoiceItem['type'],
                referenceId: '',
                ...(event.target.value === 'DISCOUNTS'
                  ? { quantity: 1, unitPrice: 0, discountType: 'FLAT' }
                  : {}),
              })
            }
          >
            {itemTypes.map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
        </label>
      </td>
      <td>
        <span className="invoice-cell-label" aria-hidden="true">
          Item
        </span>
        <div className="invoice-item-fields">
          {kind ? (
            <Select
              label={'Linked record for item ' + rowNumber}
              value={item.referenceId || null}
              options={[
                { value: createResourceValue, label: 'Create new', alwaysVisible: true },
                ...relationshipOptions(records, kind, pendingRecords),
              ]}
              searchable
              autoFocus={autoFocus}
              onChange={(value) => {
                if (value === createResourceValue) setCreating(kind);
                else onChange({ referenceId: value ?? '' });
              }}
            />
          ) : (
            <InvoiceValueField
              label="Discount"
              disablePercentage={disablePercentage}
              rowNumber={rowNumber}
              type={item.discountType ?? 'FLAT'}
              value={discountValue(item)}
              onChange={({ type, value }) =>
                onChange({
                  referenceId: '',
                  discountType: type ?? item.discountType ?? 'FLAT',
                  discountValue:
                    value ??
                    (type
                      ? (item.discountValue ??
                        (item.referenceId ? Number(item.referenceId) : undefined))
                      : undefined),
                })
              }
            />
          )}
          <input
            type="text"
            aria-label={'Remarks for item ' + rowNumber}
            placeholder="Remarks"
            value={item.description}
            onChange={(event) => onChange({ description: event.target.value })}
          />
          {kind && (
            <InvoiceValueField
              label="Modifier"
              rowNumber={rowNumber}
              type={item.modifierType ?? 'FLAT'}
              value={item.modifierValue}
              onChange={({ type, value }) =>
                onChange({
                  modifierType: type ?? item.modifierType ?? 'FLAT',
                  modifierValue: type ? item.modifierValue : value,
                })
              }
            />
          )}
          {creating &&
            createPortal(
              <div onSubmit={(event) => event.stopPropagation()}>
                <Dialog
                  open
                  variant="form"
                  title={'New ' + entityLabels[creating].singular.toLowerCase()}
                  onOpenChange={() => setCreating(null)}
                >
                  {creating === 'endorsements' ? (
                    <NewEndorsement
                      records={records}
                      optionValues={optionValues}
                      insuranceClassColors={insuranceClassColors}
                      onCancel={() => setCreating(null)}
                      onSave={finishCreate}
                    />
                  ) : (
                    <RecordForm
                      kind={creating}
                      records={records}
                      optionValues={optionValues}
                      insuranceClassColors={insuranceClassColors}
                      embedded
                      onCancel={() => setCreating(null)}
                      onSave={finishCreate}
                    />
                  )}
                </Dialog>
              </div>,
              document.body,
            )}
        </div>
      </td>
      <td className="invoice-numeric">
        <span className="invoice-cell-label" aria-hidden="true">
          Quantity
        </span>
        {item.type === 'DISCOUNTS' ? (
          <span>1</span>
        ) : (
          <input
            className="invoice-quantity"
            type="number"
            min="1"
            step="1"
            aria-label={'Quantity for item ' + rowNumber}
            value={item.quantity}
            onChange={(event) => onChange({ quantity: Math.max(1, Number(event.target.value)) })}
          />
        )}
      </td>
      <td className="invoice-numeric">
        <span className="invoice-cell-label" aria-hidden="true">
          Unit (MYR)
        </span>
        {item.type === 'DISCOUNTS' ? (
          <span>{formatInvoiceAmount(invoiceItemAmount(item, subtotal))}</span>
        ) : (
          <input
            className="invoice-price"
            type="text"
            inputMode="decimal"
            aria-label={'Unit price for item ' + rowNumber}
            value={priceDraft ?? formatInvoiceAmount(item.unitPrice)}
            onFocus={() => setPriceDraft(String(item.unitPrice))}
            onBlur={() => setPriceDraft(null)}
            onChange={(event) => {
              const value = event.target.value;
              if (!/^\d*(?:\.\d{0,2})?$/.test(value)) return;
              setPriceDraft(value);
              const amount = Number(value);
              if (Number.isFinite(amount)) onChange({ unitPrice: amount });
            }}
          />
        )}
      </td>
    </tr>
  );

  function finishCreate(record: InsuranceRecord, customer?: InsuranceRecord) {
    onCreate(record, customer);
    onChange({ referenceId: record.id });
    setCreating(null);
  }
}

function InvoiceItems({
  items,
  records,
  pendingRecords,
  optionValues,
  insuranceClassColors,
  onCreate,
  error,
  onChange,
}: {
  items: InvoiceItem[];
  records: InsuranceRecord[];
  pendingRecords: InsuranceRecord[];
  optionValues: OptionValues;
  insuranceClassColors?: InsuranceClassColors;
  onCreate: (record: InsuranceRecord, customer?: InsuranceRecord) => void;
  error?: string;
  onChange: (items: InvoiceItem[]) => void;
}) {
  const [newItemId, setNewItemId] = useState<string | null>(null);

  function updateItem(id: string, changes: Partial<InvoiceItem>) {
    onChange(items.map((item) => (item.id === id ? { ...item, ...changes } : item)));
  }

  function addItem() {
    const id = crypto.randomUUID();
    setNewItemId(id);
    onChange([
      ...items,
      { id, type: 'QUOTE', referenceId: '', description: '', quantity: 1, unitPrice: 0 },
    ]);
  }

  return (
    <section className="invoice-items">
      <h3>Invoice items</h3>
      <div className="invoice-table-wrap">
        <table className="invoice-table">
          <colgroup>
            <col className="invoice-no-column" />
            <col className="invoice-type-column" />
            <col />
            <col className="invoice-quantity-column" />
            <col className="invoice-price-column" />
          </colgroup>
          <thead>
            <tr>
              <th scope="col">No.</th>
              <th scope="col">Type</th>
              <th scope="col">Item</th>
              <th scope="col" className="invoice-numeric">
                Quantity
              </th>
              <th scope="col" className="invoice-numeric">
                Unit (MYR)
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => (
              <InvoiceItemRow
                key={item.id}
                item={item}
                index={index}
                records={records}
                pendingRecords={pendingRecords}
                optionValues={optionValues}
                insuranceClassColors={insuranceClassColors}
                onCreate={onCreate}
                autoFocus={item.id === newItemId}
                subtotal={invoiceSubtotal(items)}
                disablePercentage={items.some(
                  (other) =>
                    other.id !== item.id &&
                    other.type === 'DISCOUNTS' &&
                    other.discountType === 'PERCENTAGE',
                )}
                onChange={(changes) => updateItem(item.id, changes)}
                onRemove={() => onChange(items.filter((entry) => entry.id !== item.id))}
              />
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={5} className="invoice-add-cell">
                <button className="invoice-add" type="button" onClick={addItem}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  Add item
                </button>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
      {error && (
        <span className="field-error" role="alert">
          {error}
        </span>
      )}
      <div className="invoice-total">
        <span>Invoice total</span>
        <strong>MYR {formatInvoiceAmount(invoiceTotal(items))}</strong>
      </div>
    </section>
  );
}
