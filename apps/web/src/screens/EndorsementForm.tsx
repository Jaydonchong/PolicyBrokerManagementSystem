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
  recordStatus,
  type InsuranceRecord,
  type PolicyChanges,
} from '../data/model';
import type { OptionValues } from '../data/optionValues';
import { PolicyChangeDiff } from './PolicyChangeDiff';
import { PolicyFormFields, policyFieldsInOrder } from './PolicyFormFields';
import { PolicyUrlFields } from './PolicyUrlFields';
import { policyUrls } from '../data/policyUrls';
import { CustomerField, useCustomerDraft } from './CustomerField';
import { relationshipOptions } from './relationshipOptions';
import './EndorsementForm.css';

export function EndorsementForm({
  policy,
  records,
  optionValues,
  embedded = false,
  onSave,
  onCancel,
}: {
  policy: InsuranceRecord;
  records: InsuranceRecord[];
  optionValues: OptionValues;
  embedded?: boolean;
  onSave: (record: InsuranceRecord, customer?: InsuranceRecord) => void;
  onCancel: () => void;
}) {
  const currentUser = useCurrentUser();
  const [values, setValues] = useState(() => ({
    ...policy,
    id: ulid(),
    endorsementType: optionValues.endorsementType[0] ?? '',
    remarks: '',
  }));
  const [reference, setReference] = useState(() => 'EN-' + values.id);
  const [errors, setErrors] = useState<Partial<Record<keyof InsuranceRecord, string>>>({});
  const customer = useCustomerDraft();
  const changes: PolicyChanges = {};
  for (const key of endorsablePolicyFields) {
    const old = policy[key] || null;
    const next = values[key]?.trim() || null;
    if (old !== next) changes[key] = { old, new: next };
  }

  function submit() {
    const nextErrors: Partial<Record<keyof InsuranceRecord, string>> = {};
    if (customer.editing) nextErrors.customerId = 'Finish or close the customer form.';
    if (!values.customerId) nextErrors.customerId = 'Customer is required.';
    if (!reference.trim()) nextErrors.reference = 'Endorsement number is required.';
    if (
      records.some(
        (record) =>
          record.kind === 'endorsements' &&
          record.reference.toLowerCase() === reference.trim().toLowerCase(),
      )
    ) {
      nextErrors.reference = 'Endorsement number already exists.';
    }
    if (!values.name.trim()) nextErrors.name = 'Name is required.';
    if (!values.effectiveDate) nextErrors.effectiveDate = 'Effective date is required.';
    if (!values.endorsementType) nextErrors.endorsementType = 'Type is required.';
    if (values.effectiveDate && policy.expiryDate && values.effectiveDate > policy.expiryDate)
      nextErrors.effectiveDate = 'Effective date must be on or before the expiry date.';
    if (!Object.keys(changes).length) nextErrors.change = 'Change at least one policy field.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    const link = resolveCustomerLink(values.customerId, customer.draft, currentUser.id);
    onSave(
      {
        id: values.id,
        kind: 'endorsements',
        name: values.name.trim(),
        reference: reference.trim(),
        policyId: policy.id,
        endorsementType: values.endorsementType,
        effectiveDate: values.effectiveDate,
        createdDate: DEMO_DATE,
        createdBy: currentUser.id,
        remarks: values.remarks.trim() || undefined,
        change: changes.customerId
          ? { ...changes, customerId: { ...changes.customerId, new: link.customerId ?? null } }
          : changes,
      },
      link.customer,
    );
  }

  function renderPolicyField(field: FieldDefinition) {
    const editable = endorsablePolicyFields.some((key) => key === field.key);
    const value = values[field.key] ?? '';
    const label = field.label + (field.required ? ' *' : '');
    const update = (next: string) => setValues((previous) => ({ ...previous, [field.key]: next }));
    const display = field.relationship
      ? (records.find((record) => record.id === value)?.name ?? value)
      : field.input === 'date'
        ? formatDate(value || undefined)
        : value;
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
        {field.key === 'customerId' ? (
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
            onChange={(next) => update(next ?? '')}
          />
        ) : !editable && field.key === 'renewable' ? (
          <label className="policy-checkbox">
            <input type="checkbox" checked={value === 'Renewable'} disabled />
            <span>Renewable</span>
          </label>
        ) : !editable ? (
          <label className="q-field">
            <span>{field.label}</span>
            {field.input === 'textarea' ? (
              <textarea rows={3} value={value} disabled />
            ) : (
              <input value={display} disabled />
            )}
          </label>
        ) : field.input === 'date' ? (
          <DatePicker label={label} value={value || null} onChange={(date) => update(date ?? '')} />
        ) : (
          <label className="q-field">
            <span>{label}</span>
            <input value={value} onChange={(event) => update(event.target.value)} />
          </label>
        )}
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
      title="Create endorsement"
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
        <div className="form-grid">
          <PolicyFormFields
            fields={policyFieldsInOrder().filter(
              (field) => !['createdBy', 'createdDate', 'cancellationDate'].includes(field.key),
            )}
            renderField={renderPolicyField}
            urls={<PolicyUrlFields urls={policyUrls(policy)} disabled onChange={() => {}} />}
            afterFields={
              <label className="q-field">
                <span>Status</span>
                <input value={recordStatus({ ...values, kind: 'endorsements' })} disabled />
              </label>
            }
          />
        </div>
      </section>
      <section className="section-heading">
        <h3>Policy changes</h3>
        <PolicyChangeDiff
          changes={changes}
          records={records}
          pendingCustomerName={customer.draft?.name}
        />
        {errors.change && (
          <span className="field-error" role="alert">
            {errors.change}
          </span>
        )}
      </section>
    </SubmissionForm>
  );
}

export function NewEndorsement({
  records,
  optionValues,
  onSave,
  onCancel,
}: {
  records: InsuranceRecord[];
  optionValues: OptionValues;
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
