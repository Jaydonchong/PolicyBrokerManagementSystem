import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { RecordDetails } from './RecordDetails';

it('places record actions in a named drawer behind an ellipsis button', () => {
  const record = { id: 'p1', kind: 'policies' as const, name: 'Cargo cover', reference: 'P-1' };
  const markup = renderToStaticMarkup(
    <RecordDetails
      record={record}
      records={[record]}
      onEdit={() => {}}
      onDelete={() => {}}
      onBack={() => {}}
      onViewRecord={() => {}}
      onRemoveDocument={() => {}}
      onDownloadDocument={() => {}}
    />,
  );
  expect(markup).toContain('aria-label="Record actions"');
  expect(markup).toContain('class="q-dialog q-action-drawer"');
  expect(markup).toMatch(/Record actions<\/h2>[\s\S]*?>Edit<\/span>/);
  expect(markup).toMatch(/Record actions<\/h2>[\s\S]*?>Delete<\/span>/);
  const heading = markup.split('<dialog')[0];
  expect(heading).toMatch(
    /class="heading-actions desktop-record-actions"[\s\S]*aria-label="Delete Cargo cover"[\s\S]*aria-label="Edit Cargo cover"/,
  );
});
