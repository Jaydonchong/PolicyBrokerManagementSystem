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

  return (
    <button className="linked-resource" type="button" onClick={() => onView(record)}>
      <span>{record.name}</span>
      <strong>{record.id}</strong>
      {record.reference && <small>{record.reference}</small>}
    </button>
  );
}
