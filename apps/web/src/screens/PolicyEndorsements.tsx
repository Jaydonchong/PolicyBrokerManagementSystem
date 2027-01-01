import { StatusBadge, type TableColumn } from '@qbe/ui';
import { useState } from 'react';
import { RecordActions } from './RecordActions';
import { RecordLink } from './RecordLink';
import { ResourceTable } from './ResourceTable';
import { PolicyChangeDiff } from './PolicyChangeDiff';
import { PolicyEndorsementView } from './PolicyEndorsementView';
import './PolicyEndorsements.css';
import { fieldsByKind } from '../data/fields';
import {
  endorsablePolicyFields,
  formatDate,
  recordStatus,
  statusTone,
  type InsuranceRecord,
} from '../data/model';

function changeLabels(record: InsuranceRecord): string {
  return endorsablePolicyFields
    .filter((key) => record.change?.[key])
    .map((key) => fieldsByKind.policies.find((field) => field.key === key)!.label)
    .join(', ');
}

export function PolicyEndorsements({
  policyId,
  records,
  onViewRecord,
  onCreateInvoice,
  headingLevel: Heading = 'h2',
}: {
  policyId: string;
  records: InsuranceRecord[];
  onViewRecord: (record: InsuranceRecord) => void;
  onCreateInvoice?: (record: InsuranceRecord) => void;
  headingLevel?: 'h2' | 'h3';
}) {
  const [visibleKeys, setVisibleKeys] = useState(['name', 'type', 'effectiveDate', 'status']);
  const endorsements = records
    .filter((record) => record.kind === 'endorsements' && record.policyId === policyId)
    .sort((a, b) => (b.effectiveDate ?? '').localeCompare(a.effectiveDate ?? ''));
  const columns: TableColumn<InsuranceRecord>[] = [
    {
      key: 'name',
      label: 'Name / reference',
      hideable: false,
      minWidth: '12rem',
      render: (record) => (
        <>
          <RecordLink record={record} onView={onViewRecord}>
            <strong>{record.name}</strong>
            <small className="cell-sub">{record.reference}</small>
          </RecordLink>
          <RecordActions
            record={record}
            records={records}
            onView={onViewRecord}
            onCreateInvoice={onCreateInvoice}
            contextMenuOnly
          />
        </>
      ),
    },
    {
      key: 'type',
      label: 'Type',
      fixedWidth: '7rem',
      render: (record) => record.endorsementType || '—',
    },
    {
      key: 'effectiveDate',
      label: 'Effective date',
      fixedWidth: '8rem',
      render: (record) => formatDate(record.effectiveDate),
    },
    {
      key: 'status',
      label: 'Status',
      fixedWidth: '6rem',
      render: (record) => (
        <StatusBadge label={recordStatus(record)} tone={statusTone(recordStatus(record))} />
      ),
    },
  ];
  return (
    <section className="section-heading policy-endorsements">
      <Heading>Endorsements</Heading>
      <ResourceTable
        preferenceKey="policy-endorsements"
        queryPrefix="endorsements."
        rows={endorsements}
        columns={columns}
        rowKey={(record) => record.id}
        rowDetails={{
          heading: 'Endorsement changes',
          label: (record) => `changes for ${record.name}`,
          render: (record) => {
            const policy = records.find((item) => item.kind === 'policies' && item.id === policyId);
            return (
              <div className="endorsement-row-details">
                {policy ? (
                  <PolicyEndorsementView policy={policy} endorsement={record} records={records} />
                ) : (
                  <PolicyChangeDiff changes={record.change} records={records} />
                )}
              </div>
            );
          },
        }}
        visibleKeys={visibleKeys}
        onVisibleKeysChange={setVisibleKeys}
        emptyMessage="No endorsements linked to this policy."
        searchFields={[(record) => record.name, (record) => record.reference, changeLabels]}
      />
    </section>
  );
}
