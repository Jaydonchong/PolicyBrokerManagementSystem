import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import { RecordForm } from './RecordForm';
import { DocumentUploadDialog } from './ResourceDocuments';

it('offers document uploads while creating a policy', () => {
  const data = createSeedData();
  const markup = renderToStaticMarkup(
    <RecordForm
      kind="policies"
      records={data.records}
      optionValues={data.optionValues}
      onSave={() => {}}
      onCancel={() => {}}
      embedded
    />,
  );

  expect(markup).toContain('>Documents</h3>');
  expect(markup).not.toContain('type="file"');
  expect(markup).toContain('>Upload</button>');
});

it('requires a category and a file in the upload dialog', () => {
  const markup = renderToStaticMarkup(
    <DocumentUploadDialog categories={['Schedule']} onClose={() => {}} onUpload={() => {}} />,
  );
  expect(markup).toContain('Upload document');
  expect(markup).toContain('Document category *');
  expect(markup).toContain('type="file"');
  expect(markup).toContain('Document *');
});

it('disables upload when no categories are configured', () => {
  const markup = renderToStaticMarkup(
    <DocumentUploadDialog categories={[]} onClose={() => {}} onUpload={() => {}} />,
  );
  expect(markup).toContain('Add a document category in Settings first.');
  expect(markup).toMatch(/<button type="submit"[^>]*disabled=""/);
});
