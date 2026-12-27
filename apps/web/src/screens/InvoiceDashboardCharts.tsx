import { AnalyticsChart } from '@qbe/ui';
import { useState } from 'react';
import {
  collectedPaymentPoints,
  invoiceStatusPoints,
  type InvoicePeriod,
} from '../data/invoiceDashboard';
import type { InsuranceRecord } from '../data/model';
import { DashboardPanelHeading } from './DashboardWorkloadTable';

function InvoiceChartHeading({
  title,
  period,
  onChange,
}: {
  title: string;
  period: InvoicePeriod;
  onChange: (period: InvoicePeriod) => void;
}) {
  return (
    <DashboardPanelHeading title={title}>
      <label className="dashboard-period">
        Period
        <select
          aria-label={`${title} period`}
          value={period}
          onChange={(event) => onChange(event.target.value as InvoicePeriod)}
        >
          <option value="week">This week</option>
          <option value="month">This month</option>
          <option value="quarter">This quarter</option>
        </select>
      </label>
    </DashboardPanelHeading>
  );
}

export function InvoiceDashboardCharts({ records }: { records: InsuranceRecord[] }) {
  const [collectionPeriod, setCollectionPeriod] = useState<InvoicePeriod>('month');
  const [statusPeriod, setStatusPeriod] = useState<InvoicePeriod>('month');
  return (
    <div className="dashboard-invoice-charts">
      <AnalyticsChart
        title="Amount collected"
        headerContent={
          <InvoiceChartHeading
            title="Amount collected (RM)"
            period={collectionPeriod}
            onChange={setCollectionPeriod}
          />
        }
        kind="bar"
        valuePrefix="RM "
        yAxisStep={5000}
        points={collectedPaymentPoints(records, collectionPeriod)}
      />
      <AnalyticsChart
        title="Invoice status by issue date"
        headerContent={
          <InvoiceChartHeading
            title="Invoice status by issue date"
            period={statusPeriod}
            onChange={setStatusPeriod}
          />
        }
        kind="pie"
        points={invoiceStatusPoints(records, statusPeriod)}
      />
    </div>
  );
}
