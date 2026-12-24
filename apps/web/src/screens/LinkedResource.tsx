import type { EntityKind, InsuranceRecord } from '../data/model';
import './LinkedResource.css';

export function LinkedResource({
  id,
  kind,
  records,
  onView,
}: {
  id?: string;
  kind: EntityKind;
  records: InsuranceRecord[];
  onView: (record: InsuranceRecord) => void;
}) {
  const record = records.find((item) => item.id === id && item.kind === kind);
  if (!record) return <>—</>;
  const isUser = kind === 'users';
  const isCompanyOrSupplier = kind === 'companies' || kind === 'suppliers';

  return (
    <button className="linked-resource" type="button" onClick={() => onView(record)}>
      <span>{record.name}</span>
      {!isUser && !isCompanyOrSupplier && <strong>{record.id}</strong>}
      {isUser
        ? record.alias && <small>@{record.alias}</small>
        : record.reference && <small>{record.reference}</small>}
    </button>
  );
}
