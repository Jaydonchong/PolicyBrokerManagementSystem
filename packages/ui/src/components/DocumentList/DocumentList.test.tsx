import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { DocumentList } from './DocumentList';

it('offers download and removal without opening documents', () => {
  const markup = renderToStaticMarkup(
    <DocumentList
      documents={[{ id: '1', name: 'Policy.pdf', kind: 'PDF', sizeBytes: 1024, addedAt: 'Today' }]}
      onDownload={() => {}}
      onRemove={() => {}}
    />,
  );

  expect(markup).toContain('aria-label="Download Policy.pdf"');
  expect(markup).toContain('aria-label="Remove Policy.pdf"');
  expect(markup).not.toContain('>Open</button>');
  expect(markup).not.toContain('Add document');
});

it('labels upload and the file download icon', () => {
  const markup = renderToStaticMarkup(
    <DocumentList
      documents={[{ id: '1', name: 'Policy.pdf', kind: 'PDF', sizeBytes: 1024, addedAt: 'Today' }]}
      onUpload={() => {}}
      onDownload={() => {}}
      onRemove={() => {}}
    />,
  );

  expect(markup).toContain('>Upload</button>');
  expect(markup).toContain('<button class="q-button q-primary" type="button">');
  expect(markup).toContain('aria-label="Download Policy.pdf"');
});

it('offers download all beside upload and a trash icon for each document', () => {
  const markup = renderToStaticMarkup(
    <DocumentList
      headingLevel="h2"
      documents={[{ id: '1', name: 'Policy.pdf', kind: 'PDF', sizeBytes: 1024, addedAt: 'Today' }]}
      onUpload={() => {}}
      onDownloadAll={() => {}}
      onDownload={() => {}}
      onRemove={() => {}}
    />,
  );

  expect(markup).toContain('>Download all</button>');
  expect(markup).toContain('<button class="q-button" type="button">');
  expect(markup).toContain('aria-label="Remove Policy.pdf"');
});

it('shows document creation details in a table with creator name and alias', () => {
  const markup = renderToStaticMarkup(
    <DocumentList
      documents={[
        {
          id: '1',
          name: 'Policy.pdf',
          kind: 'PDF',
          sizeBytes: 1024,
          addedAt: '2025-12-18',
          createdBy: 'user-1',
        },
      ]}
      creators={[{ id: 'user-1', name: 'Ben Wong', alias: 'benwong' }]}
      onDownload={() => {}}
      onRemove={() => {}}
    />,
  );

  expect(markup).toContain('<table');
  expect(markup).toContain('Created date');
  expect(markup).toContain('18/12/2025');
  expect(markup).toContain('Created by');
  expect(markup).not.toContain('>Type</button>');
  expect(markup).not.toContain('>Size</button>');
  expect(markup).toContain('Ben Wong');
  expect(markup).toContain('@benwong');
  expect(markup).not.toContain('user-1');
});

it('shows a count chip beside the Documents heading when documents exist', () => {
  const document = { id: '1', name: 'Policy.pdf', kind: 'PDF', sizeBytes: 1024, addedAt: 'Today' };
  const render = (documents: (typeof document)[]) =>
    renderToStaticMarkup(
      <DocumentList
        headingLevel="h2"
        documents={documents}
        onDownload={() => {}}
        onRemove={() => {}}
      />,
    );

  expect(render([document, { ...document, id: '2' }])).toContain('aria-label="2 documents"');
  expect(render([document])).toContain('aria-label="1 document"');
  expect(render([])).not.toContain('q-document-count');
});

it('shows the category tag and handles older documents without a category', () => {
  const markup = renderToStaticMarkup(
    <DocumentList
      documents={[
        {
          id: '1',
          name: 'Schedule.pdf',
          kind: 'PDF',
          category: 'Schedule',
          sizeBytes: 1,
          addedAt: 'Today',
        },
        { id: '2', name: 'Legacy.pdf', kind: 'PDF', sizeBytes: 1, addedAt: 'Today' },
      ]}
      onDownload={() => {}}
      onRemove={() => {}}
    />,
  );
  expect(markup).toContain('>Category</button>');
  expect(markup).toContain('<span class="q-chip">Schedule</span>');
  expect(markup).toContain('Legacy.pdf');
});
