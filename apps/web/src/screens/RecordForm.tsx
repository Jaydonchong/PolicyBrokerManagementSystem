import { DatePicker, Select, SubmissionForm, type SelectOption } from '@qbe/ui';
import { useState } from 'react';
import { ulid } from 'ulid';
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

interface RecordFormProps {
  kind: EntityKind;
  record?: InsuranceRecord;
  renewalOf?: InsuranceRecord;
  invoiceFor?: InsuranceRecord;
  records: InsuranceRecord[];
  optionValues: OptionValues;
  embedded?: boolean;
  onSave: (record: InsuranceRecord) => void;
  onCancel: () => void;
}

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

function relationshipOptions(records: InsuranceRecord[], kind: EntityKind): SelectOption[] {
  return records
    .filter((record) => record.kind === kind)
    .map((record) => ({
      value: record.id,
      label: record.name,
      details: {
        id: record.id,
        showId: !['companies', 'suppliers', 'users'].includes(record.kind),
        referenceId: record.kind === 'users' ? undefined : record.reference || undefined,
      },
      description: record.kind === 'users' && record.alias ? '@' + record.alias : undefined,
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
  const fields = fieldsByKind[kind];

  function updateField(key: StringField, value: string) {
    setValues((previous) => {
      const next = { ...previous, [key]: value };
      if (key === 'customerId' && kind === 'quotes') {
        const previousCustomer = records.find((item) => item.id === previous.customerId);
        if (!previous.insured || previous.insured === previousCustomer?.name) {
          next.insured = records.find((item) => item.id === value)?.name ?? '';
        }
      }
      return next;
    });
    setErrors((previous) => ({ ...previous, [key]: undefined }));
  }

  function submit(next: InsuranceRecord) {
    const nextErrors: Partial<Record<keyof InsuranceRecord, string>> = {};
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
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    const amount = next.items?.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
    onSave({
      ...next,
      name: next.name.trim(),
      reference: next.reference.trim(),
      ...(kind === 'invoices' ? { amount: amount ?? 0 } : {}),
    });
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
      <div className="form-grid">
        {fields.map((field) => {
          const label = field.label + (field.required ? ' *' : '');
          const value = values[field.key] ?? '';
          return (
            <div className="form-field" key={field.key}>
              {field.input === 'date' ? (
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
                  display={field.display}
                  onChange={(selected) => updateField(field.key, selected ?? '')}
                />
              ) : (
                <label className="q-field">
                  <span>{label}</span>
                  {field.input === 'textarea' ? (
                    <textarea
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
          );
        })}
      </div>
      {kind === 'invoices' && (
        <InvoiceItems
          items={values.items ?? []}
          records={records}
          onChange={(items) => setValues((previous) => ({ ...previous, items }))}
        />
      )}
    </SubmissionForm>
  );
}

const itemTypes: InvoiceItem['type'][] = ['QUOTE', 'POLICY', 'RENEWAL', 'ENDORSEMENT', 'DISCOUNTS'];
function InvoiceItems({
  items,
  records,
  onChange,
}: {
  items: InvoiceItem[];
  records: InsuranceRecord[];
  onChange: (items: InvoiceItem[]) => void;
}) {
  function updateItem(id: string, changes: Partial<InvoiceItem>) {
    onChange(items.map((item) => (item.id === id ? { ...item, ...changes } : item)));
  }
  return (
    <section className="invoice-items">
      <h3>Invoice items</h3>
      {items.map((item, index) => (
        <div className="invoice-item" key={item.id}>
          <label>
            Type
            <select
              value={item.type}
              onChange={(event) =>
                updateItem(item.id, {
                  type: event.target.value as InvoiceItem['type'],
                  referenceId: '',
                })
              }
            >
              {itemTypes.map((type) => (
                <option key={type}>{type}</option>
              ))}
            </select>
          </label>
          {invoiceItemKinds[item.type] ? (
            <Select
              label="Linked record"
              value={item.referenceId || null}
              options={relationshipOptions(records, invoiceItemKinds[item.type]!)}
              searchable
              onChange={(value) => updateItem(item.id, { referenceId: value ?? '' })}
            />
          ) : (
            <label>
              Discount value
              <input
                type="number"
                value={item.referenceId}
                onChange={(event) => updateItem(item.id, { referenceId: event.target.value })}
              />
            </label>
          )}
          <label>
            Description
            <input
              value={item.description}
              onChange={(event) => updateItem(item.id, { description: event.target.value })}
            />
          </label>
          <label>
            Quantity
            <input
              type="number"
              min="1"
              value={item.quantity}
              onChange={(event) =>
                updateItem(item.id, { quantity: Math.max(1, Number(event.target.value)) })
              }
            />
          </label>
          <label>
            Unit price (MYR)
            <input
              type="number"
              min="0"
              step="0.01"
              value={item.unitPrice}
              onChange={(event) =>
                updateItem(item.id, { unitPrice: Math.max(0, Number(event.target.value)) })
              }
            />
          </label>
          <button
            className="q-button"
            type="button"
            onClick={() => onChange(items.filter((entry) => entry.id !== item.id))}
          >
            Remove item {index + 1}
          </button>
        </div>
      ))}
      <button
        className="q-button"
        type="button"
        onClick={() =>
          onChange([
            ...items,
            {
              id: crypto.randomUUID(),
              type: 'QUOTE',
              referenceId: '',
              description: '',
              quantity: 1,
              unitPrice: 0,
            },
          ])
        }
      >
        Add item
      </button>
      <strong>
        Total MYR {items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0).toFixed(2)}
      </strong>
    </section>
  );
}
