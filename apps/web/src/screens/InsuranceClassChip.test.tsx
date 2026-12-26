import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { Records } from './Records';

it('renders an insurance class as a soft chip using its configured color', () => {
  const markup = renderToStaticMarkup(
    <Records
      kind="policies"
      records={[
        {
          id: 'policy-1',
          kind: 'policies',
          name: 'Cargo',
          reference: 'POL-1',
          insuranceClass: 'Marine',
        },
      ]}
      insuranceClassColors={{ Marine: 'green' }}
      onView={() => {}}
    />,
  );
  expect(markup).toContain('q-value-chip-soft');
  expect(markup).toContain('q-value-chip-green');
  expect(markup).toContain(
    '<span class="q-value-chip q-value-chip-soft q-value-chip-green"><span class="q-value-chip-label">Marine</span></span>',
  );
  expect(markup).not.toContain('aria-label="Marine details"');
});
