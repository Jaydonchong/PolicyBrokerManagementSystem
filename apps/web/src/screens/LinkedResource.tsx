import { isChipColor, StatusBadge, ValueChip } from '@qbe/ui';
import type { EntityKind, InsuranceRecord } from '../data/model';
import './LinkedResource.css';

export function LinkedResource({
  id,
  kind,
  records,
  onView,
  showId = true,
  descriptionSuffix,
}: {
  id?: string;
  kind: EntityKind;
  records: InsuranceRecord[];
  onView: (record: InsuranceRecord) => void;
  showId?: boolean;
  descriptionSuffix?: string;
}) {
  const record = records.find((item) => item.id === id && item.kind === kind);
  if (!record) {
    return kind === 'users' && descriptionSuffix ? (
      <span className="linked-user">
        <span>—</span>
        <small>{descriptionSuffix}</small>
      </span>
    ) : (
      <>—</>
    );
  }
  if (kind === 'users') {
    const alias = record.alias?.trim();
    return (
      <span className="linked-user">
        <ValueChip
          label={alias ? '@' + alias : record.name || '—'}
          variant="soft"
          detailsTitle={record.name}
          popoverContent={<UserProfile record={record} />}
        />
        {descriptionSuffix && <small>{descriptionSuffix}</small>}
      </span>
    );
  }
  const isCompanyOrSupplier = kind === 'companies' || kind === 'suppliers';
  if (isCompanyOrSupplier) {
    return <DirectoryChip record={record} onView={() => onView(record)} />;
  }
  return (
    <button className="linked-resource" type="button" onClick={() => onView(record)}>
      <span>{record.name}</span>
      {showId && <strong>{record.id}</strong>}
      {record.reference && <small>{record.reference}</small>}
    </button>
  );
}

export function DirectoryChip({
  record,
  onView,
}: {
  record: InsuranceRecord;
  onView?: () => void;
}) {
  const isCompany = record.kind === 'companies';
  return (
    <ValueChip
      label={record.reference || record.name}
      detailsTitle={record.name}
      variant={isCompany ? 'solid' : 'outline'}
      color={isChipColor(record.chipColor) ? record.chipColor : isCompany ? 'blue' : 'green'}
      details={
        onView
          ? [
              { label: 'Reference ID', value: record.reference },
              { label: 'ID', value: record.id },
            ]
          : undefined
      }
      onView={onView}
    />
  );
}

export function UserProfile({ record }: { record: InsuranceRecord }) {
  const alias = record.alias?.trim();
  return (
    <span className="user-profile">
      <span className="user-profile-heading">
        <span className="user-profile-reference">
          <span className="q-sr-only">Reference ID </span>
          {record.reference || '—'}
        </span>
        {record.status ? (
          <StatusBadge
            label={record.status}
            tone={record.status === 'Active' ? 'success' : 'neutral'}
          />
        ) : (
          <span className="user-profile-reference">—</span>
        )}
      </span>
      <strong className="user-profile-name">{record.name || '—'}</strong>
      <span className="user-profile-alias">{alias ? '@' + alias : '—'}</span>
    </span>
  );
}
