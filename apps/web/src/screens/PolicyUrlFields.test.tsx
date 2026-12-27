import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { PolicyUrlFields } from './PolicyUrlFields';

it('shows a selectable URL list with a primary add action and secondary clear action', () => {
  const markup = renderToStaticMarkup(
    <PolicyUrlFields urls={['https://example.com/policy']} onChange={() => {}} />,
  );
  expect(markup).toContain('<select');
  expect(markup).toContain('https://example.com/policy');
  expect(markup).toMatch(/class="q-button q-primary"[^>]*aria-label="Add URL"/);
  expect(markup).toMatch(/class="q-button"[^>]*>Clear<\/button>/);
});

it('disables adding when five URLs have been supplied', () => {
  const markup = renderToStaticMarkup(
    <PolicyUrlFields urls={['a', 'b', 'c', 'd', 'e']} onChange={() => {}} />,
  );
  expect(markup).toMatch(/<input[^>]*disabled=""/);
  expect(markup).toContain('Max 5 URLs');
});
