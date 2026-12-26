import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { Select } from './Select';

it('renders linked resource values on separate rows inside the input', () => {
  const markup = renderToStaticMarkup(
    <Select
      label="Customer"
      searchable
      value="customer-1"
      options={[
        {
          value: 'customer-1',
          label: 'Selat Marine',
          details: { id: 'customer-1', referenceId: 'CUST-001' },
        },
      ]}
      onChange={() => {}}
    />,
  );

  expect(markup).toContain(
    '<span class="q-search-select-value" aria-hidden="true"><strong>Selat Marine</strong><small class="q-resource-id">customer-1</small><small>CUST-001</small></span>',
  );
});
