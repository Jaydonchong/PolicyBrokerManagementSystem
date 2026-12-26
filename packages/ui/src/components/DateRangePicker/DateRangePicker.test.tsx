import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { DateRangePicker } from './DateRangePicker';

it('displays both dates in one range input using DD/MM/YYYY', () => {
  const markup = renderToStaticMarkup(
    <DateRangePicker
      value={{ from: '2026-12-01', to: '2026-12-17' }}
      onChange={() => {}}
      quick={{ forward: true, backward: true, current: true }}
    />,
  );

  expect(markup.match(/<input\b/g)).toHaveLength(1);
  expect(markup).toContain('01/12/2026 – 17/12/2026');
  expect(markup).toContain('DD/MM/YYYY – DD/MM/YYYY');
});
