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
      <small>ID: {record.id}</small>
      {record.reference && <small>Reference ID: {record.reference}</small>}
    </button>
  );
}
