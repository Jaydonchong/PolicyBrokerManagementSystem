import { formatDate, type InsuranceRecord, type PolicyChanges } from '../data/model';
import { endorsementPolicySnapshot } from '../data/endorsementPolicySnapshot';
import { policyLink, policyUrls } from '../data/policyUrls';
import { ChangeValue } from './ChangeValue';
import { policyFieldsInOrder } from './PolicyFormFields';

export function PolicyEndorsementView({
  policy,
  endorsement,
  records,
}: {
  policy: InsuranceRecord;
  endorsement: InsuranceRecord;
  records: InsuranceRecord[];
}) {
  const snapshot = endorsementPolicySnapshot(policy, endorsement, records);
  const changes = endorsement.change;
  return (
    <dl className="q-surface policy-change-grid">
      {policyFieldsInOrder().map((field) => {
        const change = changes?.[field.key as keyof PolicyChanges];
        function display(value: string | null | undefined) {
          if (!value) return '';
          if (field.relationship)
            return records.find((record) => record.id === value)?.name ?? value;
          return field.input === 'date' ? formatDate(value) : value;
        }
        return (
          <div
            key={field.key}
            className={field.input === 'textarea' ? 'policy-change-wide' : undefined}
          >
            <dt>{field.label}</dt>
            <dd>
              {change ? (
                <ChangeValue previous={display(change.old)} next={display(change.new)} />
              ) : (
                display(snapshot[field.key]) || '—'
              )}
            </dd>
          </div>
        );
      })}
      <div className="policy-change-wide">
        <dt>URLs</dt>
        <dd>
          {policyUrls(snapshot).length ? (
            <ol className="policy-url-list">
              {policyUrls(snapshot).map((url, index) => {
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
    </dl>
  );
}
