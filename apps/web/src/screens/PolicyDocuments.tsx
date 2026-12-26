import { DocumentList, type DocumentCreator } from '@qbe/ui';
import { useState } from 'react';
import { downloadStoredDocument, downloadStoredDocuments, readDocuments } from '../data/documents';
import type { StoredDocument } from '../data/model';
import { useCurrentUser } from '../data/CurrentUserContext';

export function PolicyDocuments({
  documents,
  creators = [],
  onAdd,
  onRemove,
  onReadingChange,
}: {
  documents: StoredDocument[];
  creators?: DocumentCreator[];
  onAdd: (documents: StoredDocument[]) => void;
  onRemove: (id: string) => void;
  onReadingChange: (reading: boolean) => void;
}) {
  const currentUser = useCurrentUser();
  const [reading, setReading] = useState(false);
  const [error, setError] = useState('');

  async function addDocuments(files: File[]) {
    if (!files.length || reading) return;
    setError('');
    setReading(true);
    onReadingChange(true);
    try {
      onAdd(await readDocuments(files, currentUser.id));
    } catch (error) {
      setError(error instanceof Error ? error.message : 'A document could not be read.');
    } finally {
      setReading(false);
      onReadingChange(false);
    }
  }

  return (
    <section className="policy-documents">
      <DocumentList
        headingLevel="h3"
        documents={documents}
        creators={creators}
        onAdd={reading ? undefined : (files) => void addDocuments(files)}
        onRemove={onRemove}
        onDownloadAll={() => {
          const { missing } = downloadStoredDocuments(documents);
          setError(missing ? `${missing} document(s) had no attached file and were skipped.` : '');
        }}
        onDownload={(id) => {
          const document = documents.find((item) => item.id === id);
          if (document && !downloadStoredDocument(document)) setError('No file is attached.');
        }}
      />
      {reading && <span role="status">Reading documents…</span>}
      {error && (
        <span className="field-error" role="alert">
          {error}
        </span>
      )}
    </section>
  );
}
