import { Fragment, type ReactNode } from 'react';
import { fieldsByKind, type FieldDefinition, type StringField } from '../data/fields';
import './PolicyForm.css';

const policyFieldOrder: StringField[] = [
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
  'description2',
  'effectiveDate',
  'expiryDate',
  'issuingDate',
  'cancellationDate',
];

const sectionHeadings: Partial<Record<StringField, string>> = {
  insuranceClass: 'Insurance',
  name: 'Policy details',
  customerId: 'Relationships',
  effectiveDate: 'Dates',
};

export function policyFieldsInOrder() {
  const position = (key: StringField) => {
    const index = policyFieldOrder.indexOf(key);
    return index < 0 ? policyFieldOrder.length : index;
  };
  return [...fieldsByKind.policies].sort(
    (first, second) => position(first.key) - position(second.key),
  );
}

export function PolicyFormFields({
  fields,
  renderField,
  urls,
  afterFields,
}: {
  fields: FieldDefinition[];
  renderField: (field: FieldDefinition) => ReactNode;
  urls: ReactNode;
  afterFields?: ReactNode;
}) {
  return (
    <>
      {fields.map((field) => {
        if (field.key === 'description' || field.key === 'description2') return null;
        if (field.key === 'rootPolicyId') {
          const descriptions = fields.filter((item) =>
            ['rootPolicyId', 'description', 'description2'].includes(item.key),
          );
          return (
            <Fragment key={field.key}>
              <h3 className="policy-form-heading">Description</h3>
              <div className="policy-description-layout">
                {descriptions.map(renderField)}
                {urls}
              </div>
            </Fragment>
          );
        }
        const heading = sectionHeadings[field.key];
        return (
          <Fragment key={field.key}>
            {heading && <h3 className="policy-form-heading">{heading}</h3>}
            {renderField(field)}
          </Fragment>
        );
      })}
      {afterFields}
    </>
  );
}
