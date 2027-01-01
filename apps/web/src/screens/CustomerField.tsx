import { Select } from '@qbe/ui';
import { useState } from 'react';
import { newCustomerValue, type CustomerDraft } from '../data/customerDraft';
import { DIRECTORY_REFERENCE_MAX_LENGTH } from '../data/directoryReferences';
import { fieldsByKind } from '../data/fields';
import type { InsuranceRecord } from '../data/model';
import { referenceExists } from '../data/referenceValidation';
import { relationshipOptions, unsavedLabel } from './relationshipOptions';
import { CustomerContacts } from './CustomerContacts';
import './CustomerField.css';

export function useCustomerDraft() {
  const [draft, setDraft] = useState<CustomerDraft | null>(null);
  const [editing, setEditing] = useState(false);
  return { draft, setDraft, editing, setEditing };
}

export function CustomerField({
  records,
  value,
  state,
  onChange,
}: {
  records: InsuranceRecord[];
  value?: string;
  state: ReturnType<typeof useCustomerDraft>;
  onChange: (id: string, name: string) => void;
}) {
  if (state.editing) {
    return (
      <CustomerDraftForm
        records={records}
        initial={state.draft}
        onBack={() => state.setEditing(false)}
        onCreate={(draft) => {
          state.setDraft(draft);
          state.setEditing(false);
          onChange(newCustomerValue, draft.name);
        }}
      />
    );
  }

  const options = relationshipOptions(records, 'customers');
  if (state.draft) {
    options.unshift({
      value: newCustomerValue,
      label: state.draft.name,
      details: { id: unsavedLabel, referenceId: state.draft.reference },
    });
  }
  return (
    <div className="customer-picker-row">
      <Select
        label="Customer *"
        options={options}
        value={value || null}
        searchable
        linked
        onChange={(id) =>
          onChange(id ?? '', options.find((option) => option.value === id)?.label ?? '')
        }
      />
      <button
        className="q-button customer-create"
        type="button"
        aria-label="Create customer"
        title="Create customer"
        onClick={() => state.setEditing(true)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>
    </div>
  );
}

const emptyDraft: CustomerDraft = {
  name: '',
  reference: '',
  address: '',
  postcode: '',
  state: '',
  tinNo: '',
  ssmNo: '',
  contacts: [],
  description: '',
};

function CustomerDraftForm({
  records,
  initial,
  onBack,
  onCreate,
}: {
  records: InsuranceRecord[];
  initial: CustomerDraft | null;
  onBack: () => void;
  onCreate: (draft: CustomerDraft) => void;
}) {
  const [draft, setDraft] = useState<CustomerDraft>(initial ?? emptyDraft);
  const [error, setError] = useState('');
  const editableFields = fieldsByKind.customers.filter((field) => !field.readOnly);
  const required = editableFields.filter((field) => field.required);
  type DraftField = Exclude<keyof CustomerDraft, 'contacts'>;
  const complete = required.every((field) => Boolean(draft[field.key as DraftField]?.trim()));

  function create() {
    if (!complete) return;
    const reference = draft.reference.trim();
    if (reference.length > DIRECTORY_REFERENCE_MAX_LENGTH) {
      setError('Reference ID must be at most ' + DIRECTORY_REFERENCE_MAX_LENGTH + ' characters.');
      return;
    }
    if (referenceExists(records, { ...draft, id: newCustomerValue, kind: 'customers' })) {
      setError('Reference ID already exists for this record type.');
      return;
    }
    onCreate({
      name: draft.name.trim(),
      reference,
      address: draft.address?.trim(),
      postcode: draft.postcode?.trim(),
      state: draft.state?.trim(),
      tinNo: draft.tinNo?.trim(),
      ssmNo: draft.ssmNo?.trim(),
      contacts: draft.contacts ?? [],
      description: draft.description?.trim(),
    });
  }

  return (
    <section
      className="customer-draft"
      aria-label="Create customer"
      onKeyDown={(event) => {
        if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
          event.preventDefault();
          create();
        }
      }}
    >
      <h3>Create customer</h3>
      <div className="form-grid">
        {editableFields.map((field) => {
          const key = field.key as DraftField;
          if (field.input === 'select') {
            return (
              <Select
                key={key}
                label={field.label + (field.required ? ' *' : '')}
                options={(field.options ?? []).map((value) => ({ value, label: value }))}
                value={draft[key] || null}
                searchable
                onChange={(value) => {
                  setDraft((previous) => ({ ...previous, [key]: value ?? '' }));
                  setError('');
                }}
              />
            );
          }
          const props = {
            value: draft[key] ?? '',
            onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
              setDraft((previous) => ({ ...previous, [key]: event.target.value }));
              setError('');
            },
          };
          return (
            <label className="q-field" key={key}>
              <span>
                {field.label}
                {field.required ? ' *' : ''}
              </span>
              {field.input === 'textarea' ? (
                <textarea rows={3} {...props} />
              ) : (
                <input
                  {...props}
                  autoFocus={key === 'name'}
                  maxLength={key === 'reference' ? DIRECTORY_REFERENCE_MAX_LENGTH : undefined}
                />
              )}
            </label>
          );
        })}
        <div className="customer-contacts-field">
          <CustomerContacts
            contacts={draft.contacts}
            onChange={(contacts) => setDraft((previous) => ({ ...previous, contacts }))}
          />
        </div>
      </div>
      {error && (
        <span className="field-error" role="alert">
          {error}
        </span>
      )}
      <div className="q-form-actions">
        <button className="q-button" type="button" onClick={onBack}>
          Back
        </button>
        <button className="q-button q-primary" type="button" disabled={!complete} onClick={create}>
          Create
        </button>
      </div>
    </section>
  );
}
