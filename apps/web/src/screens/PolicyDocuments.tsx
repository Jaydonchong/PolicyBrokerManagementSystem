import { DocumentList } from '@qbe/ui';
import { useState } from 'react';
import { downloadStoredDocument, readDocuments } from '../data/documents';
import type { StoredDocument } from '../data/model';

export function PolicyDocuments({
  documents,
  onAdd,
  onRemove,
  onReadingChange,
}: {
  documents: StoredDocument[];
  onAdd: (documents: StoredDocument[]) => void;
  onRemove: (id: string) => void;
  onReadingChange: (reading: boolean) => void;
}) {
  const [reading, setReading] = useState(false);
  const [error, setError] = useState('');

  async function addDocuments(files: File[]) {
    if (!files.length || reading) return;
    setError('');
    setReading(true);
    onReadingChange(true);
    try {
      onAdd(await readDocuments(files));
    } catch (error) {
      setError(error instanceof Error ? error.message : 'A document could not be read.');
    } finally {
      setReading(false);
      onReadingChange(false);
    }
  }

  return (
    <section className="policy-documents">
      <h3>Documents</h3>
      <DocumentList
        documents={documents}
        onAdd={reading ? undefined : (files) => void addDocuments(files)}
        onRemove={onRemove}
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
