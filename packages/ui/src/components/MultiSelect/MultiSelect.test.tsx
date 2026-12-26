import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { MultiSelect } from './MultiSelect';

it('renders selected values using the option renderer', () => {
  const markup = renderToStaticMarkup(
    <MultiSelect
      label="Company"
      options={[{ value: 'company-1', label: 'Harborline Brokers' }]}
      value={['company-1']}
      onChange={() => {}}
      renderOption={() => <span className="custom-chip">Harborline</span>}
    />,
  );
  expect(markup).toContain('<span class="custom-chip">Harborline</span>');
  expect(markup).toContain('aria-label="Remove Harborline Brokers"');
});
