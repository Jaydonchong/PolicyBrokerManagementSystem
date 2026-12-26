import { DatePicker, Select, SubmissionForm, type SelectOption } from '@qbe/ui';
import { Fragment, useState } from 'react';
import { ulid } from 'ulid';
import { newCustomerValue, resolveCustomerLink } from '../data/customerDraft';
import { fieldsByKind, type FieldDefinition, type StringField } from '../data/fields';
import {
  DEMO_DATE,
  entityLabels,
  invoiceItemKinds,
  invoiceTypeFor,
  type EntityKind,
  type InsuranceRecord,
  type InvoiceItem,
} from '../data/model';
import type { OptionValues } from '../data/optionValues';
import { validateQuoteDates } from '../data/validation';
import { CustomerField, useCustomerDraft } from './CustomerField';
import { relationshipOptions } from './relationshipOptions';
import './PolicyForm.css';

interface RecordFormProps {
  kind: EntityKind;
  record?: InsuranceRecord;
  renewalOf?: InsuranceRecord;
  invoiceFor?: InsuranceRecord;
  records: InsuranceRecord[];
  optionValues: OptionValues;
  embedded?: boolean;
  onSave: (record: InsuranceRecord, customer?: InsuranceRecord) => void;
  onCancel: () => void;
}

const policyFormOrder: StringField[] = [
  'insuranceClass',
  'renewable',
  'name',
  'reference',
  'policyNumber',
  'customerId',
  'companyId',
  'supplierId',
  'rootPolicyId',
  'description',
  'effectiveDate',
  'expiryDate',
  'issuingDate',
  'cancellationDate',
];

const policySectionHeadings: Partial<Record<StringField, string>> = {
  insuranceClass: 'Insurance',
  name: 'Policy details',
  customerId: 'Relationships',
  description: 'Description',
  effectiveDate: 'Dates',
};

function policyFieldPosition(key: StringField) {
  const position = policyFormOrder.indexOf(key);
  return position < 0 ? policyFormOrder.length : position;
}

const policyFormFields = [...fieldsByKind.policies].sort(
  (first, second) => policyFieldPosition(first.key) - policyFieldPosition(second.key),
);

function newRecord(kind: EntityKind, records: InsuranceRecord[]): InsuranceRecord {
  return {
    id: ulid(),
    kind,
    name: '',
    reference: '',
    ...(['users', 'companies', 'suppliers'].includes(kind) ? { status: 'Active' } : {}),
    ...(kind === 'endorsements' ? { status: 'Effective' } : {}),
    createdDate: DEMO_DATE,
    createdBy: records.find((record) => record.kind === 'users')?.id,
    ...(kind === 'policies' ? { renewable: 'Renewable' } : {}),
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
    !field.options && existingValue && !values.includes(existingValue)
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
  embedded = false,
  onSave,
  onCancel,
}: RecordFormProps) {
  const [values, setValues] = useState<InsuranceRecord>(() =>
    record
      ? structuredClone(record)
      : {
          ...newRecord(kind, records),
          ...(kind === 'policies' && renewalOf ? renewalFields(renewalOf) : {}),
          ...(kind === 'invoices' && invoiceFor ? invoiceFields(invoiceFor, records) : {}),
        },
  );
  const [errors, setErrors] = useState<Partial<Record<keyof InsuranceRecord, string>>>({});
  const customer = useCustomerDraft();
  const isPolicyCreation = kind === 'policies' && !record;
  const fields = isPolicyCreation ? policyFormFields : fieldsByKind[kind];

  function updateField(key: StringField, value: string, customerName?: string) {
    setValues((previous) => {
      const next = { ...previous, [key]: value };
      if (key === 'customerId' && kind === 'quotes') {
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
    setErrors((previous) => ({ ...previous, [key]: undefined }));
  }

  function submit(next: InsuranceRecord) {
    const nextErrors: Partial<Record<keyof InsuranceRecord, string>> = {};
    if (customer.editing) nextErrors.customerId = 'Finish or close the customer form.';
    fields.forEach((field) => {
      if (field.required && !next[field.key]?.trim())
        nextErrors[field.key] = field.label + ' is required.';
    });
    if (
      records.some(
        (item) =>
          item.kind === kind &&
          item.id !== next.id &&
          (kind !== 'policies' || item.companyId === next.companyId) &&
          item.reference.toLowerCase() === next.reference.trim().toLowerCase(),
      )
    ) {
      nextErrors.reference =
        kind === 'policies'
          ? 'Reference ID already exists for this company.'
          : 'Reference ID already exists for this record type.';
    }
    if (next.expiryDate && next.effectiveDate && next.expiryDate < next.effectiveDate) {
      nextErrors.expiryDate = 'Expiry must be on or after the effective date.';
    }
    if (kind === 'quotes') {
      const error = validateQuoteDates(next);
      if (error) nextErrors.securedDate = error;
    }
    if (kind === 'invoices') {
      if (next.issuingDate && next.issuingDate > DEMO_DATE)
        nextErrors.issuingDate = 'Issuing date cannot be in the future.';
      if (next.paidDate && next.issuingDate && next.paidDate < next.issuingDate)
        nextErrors.paidDate = 'Paid date must be on or after the issuing date.';
      if (next.items?.some((item) => !isCompleteInvoiceItem(item)))
        nextErrors.items = 'Complete the linked record or discount value for each invoice item.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    const amount = invoiceTotal(next.items ?? []);
    const link = resolveCustomerLink(next.customerId, customer.draft);
    onSave(
      {
        ...next,
        ...(link.customer ? { customerId: link.customerId } : {}),
        name: next.name.trim(),
        reference: next.reference.trim(),
        ...(kind === 'invoices' ? { amount } : {}),
      },
      link.customer,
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
      <div className={isPolicyCreation ? 'form-grid policy-form-grid' : 'form-grid'}>
        {fields.map((field) => {
          const label = field.label + (field.required ? ' *' : '');
          const value = values[field.key] ?? '';
          const heading = isPolicyCreation ? policySectionHeadings[field.key] : undefined;
          return (
            <Fragment key={field.key}>
              {heading && <h3 className="policy-form-heading">{heading}</h3>}
              <div
                data-field={isPolicyCreation ? field.key : undefined}
                className={
                  field.key === 'customerId' && customer.editing
                    ? 'form-field customer-field-open'
                    : 'form-field'
                }
              >
                {field.key === 'customerId' ? (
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
                    searchable={Boolean(field.relationship)}
                    linked={Boolean(field.relationship)}
                    display={field.display}
                    onChange={(selected) => updateField(field.key, selected ?? '')}
                  />
                ) : (
                  <label className="q-field">
                    <span>{label}</span>
                    {field.input === 'textarea' ? (
                      <textarea
                        rows={isPolicyCreation ? 3 : undefined}
                        value={value}
                        onChange={(event) => updateField(field.key, event.target.value)}
                      />
                    ) : (
                      <input
                        value={value}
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
        })}
      </div>
      {kind === 'invoices' && (
        <InvoiceItems
          items={values.items ?? []}
          records={records}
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

const itemTypes: InvoiceItem['type'][] = ['QUOTE', 'POLICY', 'RENEWAL', 'ENDORSEMENT', 'DISCOUNTS'];

function formatInvoiceAmount(amount: number) {
  return amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function isCompleteInvoiceItem(item: InvoiceItem) {
  return Boolean(item.referenceId.trim());
}

function invoiceTotal(items: InvoiceItem[]) {
  return items.reduce(
    (sum, item) => sum + (isCompleteInvoiceItem(item) ? item.quantity * item.unitPrice : 0),
    0,
  );
}

function InvoiceItemRow({
  item,
  index,
  records,
  autoFocus,
  onChange,
  onRemove,
}: {
  item: InvoiceItem;
  index: number;
  records: InsuranceRecord[];
  autoFocus: boolean;
  onChange: (changes: Partial<InvoiceItem>) => void;
  onRemove: () => void;
}) {
  const [priceDraft, setPriceDraft] = useState<string | null>(null);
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
              onChange({ type: event.target.value as InvoiceItem['type'], referenceId: '' })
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
              options={relationshipOptions(records, kind)}
              searchable
              autoFocus={autoFocus}
              onChange={(value) => onChange({ referenceId: value ?? '' })}
            />
          ) : (
            <input
              type="number"
              aria-label={'Discount value for item ' + rowNumber}
              placeholder="Discount value"
              autoFocus={autoFocus}
              value={item.referenceId}
              onChange={(event) => onChange({ referenceId: event.target.value })}
            />
          )}
          <input
            type="text"
            aria-label={'Remarks for item ' + rowNumber}
            placeholder="Remarks"
            value={item.description}
            onChange={(event) => onChange({ description: event.target.value })}
          />
        </div>
      </td>
      <td className="invoice-numeric">
        <span className="invoice-cell-label" aria-hidden="true">
          Quantity
        </span>
        <input
          className="invoice-quantity"
          type="number"
          min="1"
          step="1"
          aria-label={'Quantity for item ' + rowNumber}
          value={item.quantity}
          onChange={(event) => onChange({ quantity: Math.max(1, Number(event.target.value)) })}
        />
      </td>
      <td className="invoice-numeric">
        <span className="invoice-cell-label" aria-hidden="true">
          Unit (MYR)
        </span>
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
      </td>
    </tr>
  );
}

function InvoiceItems({
  items,
  records,
  error,
  onChange,
}: {
  items: InvoiceItem[];
  records: InsuranceRecord[];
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
                autoFocus={item.id === newItemId}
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
