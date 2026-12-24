import { DatePicker, DateRangePicker, MultiSelect, Select, type DateRange } from '@qbe/ui';
import { useState } from 'react';
import { DEMO_DATE, type InsuranceRecord } from '../data/model';

export function SharedControls({ records }: { records: InsuranceRecord[] }) {
  const [date, setDate] = useState<string | null>(DEMO_DATE);
  const [range, setRange] = useState<DateRange>({ from: null, to: null });
  const [customer, setCustomer] = useState<string | null>(null);
  const [company, setCompany] = useState<string | null>(null);
  const [user, setUser] = useState<string | null>(null);
  const [statuses, setStatuses] = useState([
    'Issued',
    'Expiring soon',
    'Awaiting issue',
    'Cancelled',
  ]);
  function options(kind: InsuranceRecord['kind']) {
    return records
      .filter((record) => record.kind === kind)
      .map((record) => ({
        value: record.id,
        label: record.name,
        description: record.alias ? '@' + record.alias : undefined,
      }));
  }
  return (
    <section className="screen">
      <div className="screen-heading">
        <div>
          <span className="eyebrow">Component examples</span>
          <h1>Shared controls</h1>
          <p>Explore the controlled inputs with prototype data.</p>
        </div>
      </div>
      <div className="control-grid">
        <div className="q-surface control-example">
          <h2>Single date</h2>
          <DatePicker label="Created date" value={date} onChange={setDate} />
        </div>
        <div className="q-surface control-example">
          <h2>Date range</h2>
          <DateRangePicker
            value={range}
            onChange={setRange}
            today={DEMO_DATE}
            quick={{ forward: true, backward: true, current: true }}
          />
        </div>
        <div className="q-surface control-example">
          <h2>Customer selector</h2>
          <Select
            label="Customer"
            options={options('customers')}
            value={customer}
            onChange={setCustomer}
            searchable
          />
        </div>
        <div className="q-surface control-example">
          <h2>Company selector</h2>
          <Select
            label="Company"
            options={options('companies')}
            value={company}
            onChange={setCompany}
            display="chip"
          />
        </div>
        <div className="q-surface control-example">
          <h2>User picker</h2>
          <Select
            label="Secured by"
            options={options('users')}
            value={user}
            onChange={setUser}
            display="user"
          />
        </div>
        <div className="q-surface control-example">
          <h2>Multi-select</h2>
          <MultiSelect
            label="Status"
            value={statuses}
            onChange={setStatuses}
            options={['Issued', 'Expiring soon', 'Awaiting issue', 'Cancelled'].map((value) => ({
              value,
              label: value,
            }))}
          />
        </div>
      </div>
    </section>
  );
}
