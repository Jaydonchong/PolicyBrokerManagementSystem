import { DatePicker, Select, SubmissionForm } from '@qbe/ui';
import { useState } from 'react';
import { ulid } from 'ulid';
import { resolveCustomerLink } from '../data/customerDraft';
import { useCurrentUser } from '../data/CurrentUserContext';
import type { FieldDefinition } from '../data/fields';
import {
  DEMO_DATE,
  endorsablePolicyFields,
  formatDate,
  type InsuranceRecord,
  type PolicyChanges,
} from '../data/model';
import type { InsuranceClassColors, OptionValues } from '../data/optionValues';
import { ChangeValue } from './ChangeValue';
import {
  currentPolicySnapshot,
  endorsementPolicySnapshot,
} from '../data/endorsementPolicySnapshot';
import { PolicyFormFields, policyFieldsInOrder } from './PolicyFormFields';
import { PolicyUrlFields } from './PolicyUrlFields';
import { policyUrls } from '../data/policyUrls';
import { CustomerField, useCustomerDraft } from './CustomerField';
import { relationshipOptions } from './relationshipOptions';
import { selectionOptionRenderer } from './SelectionChip';
import './EndorsementForm.css';
import './PolicyForm.css';

export function EndorsementForm({
  policy,
  endorsement,
  records,
  optionValues,
  insuranceClassColors,
  embedded = false,
  onSave,
  onCancel,
}: {
  policy: InsuranceRecord;
  endorsement?: InsuranceRecord;
  records: InsuranceRecord[];
  optionValues: OptionValues;
  insuranceClassColors?: InsuranceClassColors;
  embedded?: boolean;
  onSave: (record: InsuranceRecord, customer?: InsuranceRecord) => void;
  onCancel: () => void;
}) {
  const currentUser = useCurrentUser();
  const baseline = endorsement
    ? endorsementPolicySnapshot(policy, endorsement, records, 'before')
    : currentPolicySnapshot(policy, records);
  const [values, setValues] = useState(() => {
    let initial = { ...baseline };
    for (const key of endorsablePolicyFields) {
      const change = endorsement?.change?.[key];
      if (change) initial = { ...initial, [key]: change.new ?? undefined };
    }
    return {
      ...initial,
      id: endorsement?.id ?? ulid(),
      endorsementType: endorsement?.endorsementType ?? optionValues.endorsementType[0] ?? '',
      remarks: endorsement?.remarks ?? '',
    };
  });
  const [reference, setReference] = useState(() => endorsement?.reference ?? 'EN-' + values.id);
  const [effectiveDate, setEffectiveDate] = useState(endorsement?.effectiveDate ?? DEMO_DATE);
  const [errors, setErrors] = useState<
    Partial<Record<keyof InsuranceRecord | 'endorsementEffectiveDate', string>>
  >({});
  const customer = useCustomerDraft();
  const changes: PolicyChanges = {};
  for (const key of endorsablePolicyFields) {
    const old = baseline[key] || null;
    const next = values[key]?.trim() || null;
    if (old !== next) changes[key] = { old, new: next };
  }

  function submit() {
    const nextErrors: Partial<Record<keyof InsuranceRecord | 'endorsementEffectiveDate', string>> =
      {};
    if (customer.editing) nextErrors.customerId = 'Finish or close the customer form.';
    if (!values.customerId) nextErrors.customerId = 'Customer is required.';
    if (!reference.trim()) nextErrors.reference = 'Endorsement number is required.';
    if (
      records.some(
        (record) =>
          record.kind === 'endorsements' &&
          record.id !== endorsement?.id &&
          record.reference.toLowerCase() === reference.trim().toLowerCase(),
      )
    ) {
      nextErrors.reference = 'Endorsement number already exists.';
    }
    if (!values.name.trim()) nextErrors.name = 'Name is required.';
    if (!effectiveDate)
      nextErrors.endorsementEffectiveDate = 'Endorsement effective date is required.';
    if (!values.effectiveDate) nextErrors.effectiveDate = 'Policy effective date is required.';
    if (!values.expiryDate) nextErrors.expiryDate = 'Expiry date is required.';
    if (!values.endorsementType) nextErrors.endorsementType = 'Type is required.';
    if (values.effectiveDate && values.expiryDate && values.effectiveDate > values.expiryDate)
      nextErrors.effectiveDate = 'Effective date must be on or before the expiry date.';
    if (!Object.keys(changes).length) nextErrors.change = 'Change at least one policy field.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    const link = resolveCustomerLink(values.customerId, customer.draft, currentUser.id);
    onSave(
      {
        ...endorsement,
        id: values.id,
        kind: 'endorsements',
        name:
          endorsement && endorsement.name !== endorsement.change?.name?.new
            ? endorsement.name
            : values.name.trim(),
        reference: reference.trim(),
        policyId: policy.id,
        endorsementType: values.endorsementType,
        effectiveDate,
        createdDate: endorsement?.createdDate ?? DEMO_DATE,
        createdBy: endorsement?.createdBy ?? currentUser.id,
        remarks: values.remarks.trim() || undefined,
        change: changes.customerId
          ? { ...changes, customerId: { ...changes.customerId, new: link.customerId ?? null } }
          : changes,
      },
      link.customer,
    );
  }

  function renderPolicyField(field: FieldDefinition) {
    const editable =
      field.key !== 'cancellationDate' && endorsablePolicyFields.some((key) => key === field.key);
    const value = values[field.key] ?? '';
    const label = field.label + (field.required ? ' *' : '');
    const update = (next: string) => setValues((previous) => ({ ...previous, [field.key]: next }));
    const display = field.relationship
      ? (records.find((record) => record.id === value)?.name ?? value)
      : field.input === 'date'
        ? formatDate(value || undefined)
        : value;
    const change = changes[field.key as keyof PolicyChanges];
    const previous = change?.old
      ? field.relationship
        ? (records.find((record) => record.id === change.old)?.name ?? change.old)
        : field.input === 'date'
          ? formatDate(change.old)
          : change.old
      : null;
    return (
      <div
        data-field={field.key}
        className={
          field.key === 'customerId' && customer.editing
            ? 'form-field customer-field-open'
            : 'form-field'
        }
        key={field.key}
      >
        {change && previous && <ChangeValue previous={previous} next={null} />}
        {change && <span className="change-input-label">{change.new ? 'Added' : 'New value'}</span>}
        <div
          className={
            change?.new ? 'change-value change-value-added endorsement-change-input' : undefined
          }
        >
          {field.input === 'textarea' ? (
            <div className="q-field endorsement-description">
              <span className="q-muted">{field.label}</span>
              <p>{value || '—'}</p>
            </div>
          ) : field.key === 'customerId' ? (
            <CustomerField
              records={records}
              value={value}
              state={customer}
              onChange={(id) => {
                setValues((previous) => ({ ...previous, customerId: id }));
                setErrors((previous) => ({ ...previous, customerId: undefined }));
              }}
            />
          ) : !editable && field.relationship ? (
            <Select
              label={field.label}
              options={relationshipOptions(records, field.relationship)}
              value={value || null}
              searchable
              linked
              disabled
              renderOption={selectionOptionRenderer(field.key, records, insuranceClassColors)}
              onChange={(next) => update(next ?? '')}
            />
          ) : !editable && field.key === 'insuranceClass' ? (
            <Select
              label={field.label}
              options={value ? [{ value, label: value }] : []}
              value={value || null}
              disabled
              renderOption={selectionOptionRenderer(field.key, records, insuranceClassColors)}
              onChange={() => {}}
            />
          ) : !editable && field.key === 'renewable' ? (
            <label className="policy-checkbox">
              <input type="checkbox" checked={value === 'Renewable'} disabled />
              <span>Renewable</span>
            </label>
          ) : !editable ? (
            <label className="q-field">
              <span>{field.label}</span>
              <input value={display} disabled />
            </label>
          ) : field.input === 'date' ? (
            <DatePicker
              label={label}
              value={value || null}
              onChange={(date) => update(date ?? '')}
            />
          ) : (
            <label className="q-field">
              <span>{label}</span>
              <input value={value} onChange={(event) => update(event.target.value)} />
            </label>
          )}
        </div>
        {errors[field.key] && (
          <span className="field-error" role="alert">
            {errors[field.key]}
          </span>
        )}
      </div>
    );
  }

  return (
    <SubmissionForm
      title={endorsement ? 'Edit endorsement' : 'Create endorsement'}
      embedded={embedded}
      values={values}
      errors={errors}
      onChange={setValues}
      onSubmit={submit}
      onCancel={onCancel}
    >
      <section className="endorsement-form-details">
        <h3>Endorsement details</h3>
        <div className="form-grid">
          <label className="q-field">
            <span>Endorsement number *</span>
            <input value={reference} onChange={(event) => setReference(event.target.value)} />
            {errors.reference && (
              <span className="field-error" role="alert">
                {errors.reference}
              </span>
            )}
          </label>
          <div className="form-field">
            <Select
              label="Type *"
              options={optionValues.endorsementType.map((value) => ({ value, label: value }))}
              value={values.endorsementType || null}
              onChange={(value) =>
                setValues((previous) => ({ ...previous, endorsementType: value ?? '' }))
              }
            />
            {errors.endorsementType && (
              <span className="field-error" role="alert">
                {errors.endorsementType}
              </span>
            )}
          </div>
          <div className="form-field">
            <DatePicker
              label="Endorsement effective date"
              value={effectiveDate || null}
              onChange={(date) => setEffectiveDate(date ?? '')}
            />
            {errors.endorsementEffectiveDate && (
              <span className="field-error" role="alert">
                {errors.endorsementEffectiveDate}
              </span>
            )}
          </div>
          <label className="q-field">
            <span>Remarks</span>
            <textarea
              rows={3}
              value={values.remarks}
              onChange={(event) =>
                setValues((previous) => ({ ...previous, remarks: event.target.value }))
              }
            />
          </label>
        </div>
      </section>
      <section className="endorsement-policy-fields">
        <h3>Policy fields</h3>
        {!Object.keys(changes).length && <p>No policy changes recorded.</p>}
        <div className="form-grid policy-form-grid">
          <PolicyFormFields
            fields={policyFieldsInOrder()}
            renderField={renderPolicyField}
            urls={<PolicyUrlFields urls={policyUrls(policy)} disabled onChange={() => {}} />}
          />
        </div>
      </section>
      {errors.change && (
        <span className="field-error" role="alert">
          {errors.change}
        </span>
      )}
    </SubmissionForm>
  );
}

export function NewEndorsement({
  records,
  optionValues,
  insuranceClassColors,
  onSave,
  onCancel,
}: {
  records: InsuranceRecord[];
  optionValues: OptionValues;
  insuranceClassColors?: InsuranceClassColors;
  onSave: (record: InsuranceRecord, customer?: InsuranceRecord) => void;
  onCancel: () => void;
}) {
  const [policyId, setPolicyId] = useState<string | null>(null);
  const policies = records.filter((record) => record.kind === 'policies');
  const policy = policies.find((record) => record.id === policyId);
  return (
    <>
      <Select
        label="Policy"
        value={policyId}
        searchable
        options={policies.map((record) => ({
          value: record.id,
          label: record.name,
          details: { id: record.id, referenceId: record.reference },
        }))}
        onChange={setPolicyId}
      />
      {policy && (
        <EndorsementForm
          key={policy.id}
          policy={policy}
          records={records}
          optionValues={optionValues}
          insuranceClassColors={insuranceClassColors}
          onSave={onSave}
          onCancel={onCancel}
          embedded
        />
      )}
      {!policy && (
        <button className="q-button" type="button" onClick={onCancel}>
          Cancel
        </button>
      )}
    </>
  );
}
