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

  expect(markup).toContain('>Download</button>');
  expect(markup).toContain('>Remove</button>');
  expect(markup).not.toContain('>Open</button>');
  expect(markup).not.toContain('Add document');
});
