import { fieldsByKind } from '../data/fields';
import {
  endorsablePolicyFields,
  formatDate,
  type InsuranceRecord,
  type PolicyChanges,
} from '../data/model';
import { newCustomerValue } from '../data/customerDraft';
import { ChangeValue } from './ChangeValue';

export function PolicyChangeDiff({
  changes,
  records = [],
  pendingCustomerName,
}: {
  changes?: PolicyChanges;
  records?: InsuranceRecord[];
  pendingCustomerName?: string;
}) {
  const fields = endorsablePolicyFields.filter((key) => changes?.[key]);
  if (!fields.length) return <p>No policy changes recorded.</p>;

  return (
    <dl className="q-surface policy-change-grid">
      {fields.map((key) => {
        const field = fieldsByKind.policies.find((entry) => entry.key === key)!;
        const change = changes![key]!;
        function display(value: string | null) {
          if (!value) return null;
          if (key === 'customerId') {
            return value === newCustomerValue
              ? pendingCustomerName || 'New'
              : (records.find((record) => record.id === value)?.name ?? value);
          }
          return field.input === 'date' ? formatDate(value) : value;
        }
        return (
          <div key={key}>
            <dt>{field.label}</dt>
            <dd>
              <ChangeValue previous={display(change.old)} next={display(change.new)} />
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
