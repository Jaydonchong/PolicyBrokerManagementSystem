import { fieldsByKind } from '../data/fields';
import {
  endorsablePolicyFields,
  formatDate,
  type InsuranceRecord,
  type PolicyChanges,
} from '../data/model';
import { newCustomerValue } from '../data/customerDraft';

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
    <div className="q-table-scroll">
      <table className="q-table">
        <thead>
          <tr>
            <th scope="col">Field</th>
            <th scope="col">Previous value</th>
            <th scope="col">New value</th>
          </tr>
        </thead>
        <tbody>
          {fields.map((key) => {
            const field = fieldsByKind.policies.find((entry) => entry.key === key)!;
            const change = changes![key]!;
            const display = (value: string | null) => {
              if (key === 'customerId') {
                return value === newCustomerValue
                  ? pendingCustomerName || 'New'
                  : records.find((record) => record.id === value)?.name || value || '—';
              }
              return field.input === 'date' ? formatDate(value ?? undefined) : value || '—';
            };
            return (
              <tr key={key}>
                <th scope="row">{field.label}</th>
                <td>{display(change.old)}</td>
                <td>{display(change.new)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
