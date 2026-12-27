import { StatusBadge, type TableColumn } from '@qbe/ui';
import { formatDate, recordStatus, statusTone, type InsuranceRecord } from '../data/model';
import { RecordLink } from './RecordLink';
import { ResourceTable } from './ResourceTable';

export function PolicyRenewalHistory({
  policy,
  records,
  onViewRecord,
}: {
  policy: InsuranceRecord;
  records: InsuranceRecord[];
  onViewRecord: (record: InsuranceRecord) => void;
}) {
  const rootId = policy.rootPolicyId || policy.id;
  const policies = records
    .filter((record) => record.kind === 'policies' && (record.rootPolicyId || record.id) === rootId)
    .sort((a, b) => (b.effectiveDate ?? '').localeCompare(a.effectiveDate ?? ''));
  const hasRenewal = policies.some((record) => record.id !== rootId);
  const columns: TableColumn<InsuranceRecord>[] = [
    {
      key: 'name',
      label: 'Name / reference',
      render: (record) => (
        <RecordLink record={record} onView={onViewRecord}>
          <strong>{record.name}</strong>
          <small className="cell-sub">{record.reference}</small>
        </RecordLink>
      ),
    },
    { key: 'created', label: 'Created', render: (record) => formatDate(record.createdDate) },
    { key: 'effective', label: 'Effective', render: (record) => formatDate(record.effectiveDate) },
    { key: 'expiry', label: 'Expiry', render: (record) => formatDate(record.expiryDate) },
    {
      key: 'status',
      label: 'Status',
      render: (record) => (
        <StatusBadge
          label={recordStatus(record, records)}
          tone={statusTone(recordStatus(record, records))}
        />
      ),
    },
  ];
  return (
    <section className="section-heading policy-renewal-history">
      <h3>Renewal History</h3>
      <ResourceTable
        rows={hasRenewal ? policies : []}
        columns={columns}
        rowKey={(record) => record.id}
        visibleKeys={['name', 'created', 'effective', 'expiry', 'status']}
        onVisibleKeysChange={() => {}}
        emptyMessage="no renewal history"
        showToolbar={false}
      />
    </section>
  );
}
