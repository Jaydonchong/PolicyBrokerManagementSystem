import { Dialog, DocumentList, Select, type DocumentCreator } from '@qbe/ui';
import { useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { useCurrentUser } from '../data/CurrentUserContext';
import { downloadStoredDocument, downloadStoredDocuments, readDocuments } from '../data/documents';
import type { StoredDocument } from '../data/model';

export function ResourceDocuments({
  documents,
  creators = [],
  categories,
  headingLevel = 'h3',
  onAdd,
  onRemove,
  onDownload,
  onDownloadAll,
  onReadingChange,
}: {
  documents: StoredDocument[];
  creators?: DocumentCreator[];
  categories: string[];
  headingLevel?: 'h2' | 'h3';
  onAdd?: (documents: StoredDocument[]) => boolean | void;
  onRemove: (id: string) => void;
  onDownload?: (id: string) => void;
  onDownloadAll?: () => void;
  onReadingChange?: (reading: boolean) => void;
}) {
  const [uploadOpen, setUploadOpen] = useState(false);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState('');
  const currentUser = useCurrentUser();

  async function upload(file: File, category: string) {
    if (!onAdd || reading || !categories.includes(category)) return;
    setError('');
    setReading(true);
    onReadingChange?.(true);
    try {
      const documents = await readDocuments([file], currentUser.id, category);
      if (onAdd(documents) === false) {
        setError('The document could not be saved. Check browser storage and try again.');
      } else {
        setUploadOpen(false);
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'A document could not be read.');
    } finally {
      setReading(false);
      onReadingChange?.(false);
    }
  }

  return (
    <section className="policy-documents">
      <DocumentList
        headingLevel={headingLevel}
        documents={documents}
        creators={creators}
        onUpload={
          onAdd
            ? () => {
                setError('');
                setUploadOpen(true);
              }
            : undefined
        }
        onRemove={onRemove}
        onDownloadAll={
          onDownloadAll ??
          (() => {
            const { missing } = downloadStoredDocuments(documents);
            setError(
              missing ? `${missing} document(s) had no attached file and were skipped.` : '',
            );
          })
        }
        onDownload={
          onDownload ??
          ((id) => {
            const document = documents.find((item) => item.id === id);
            if (document && !downloadStoredDocument(document)) setError('No file is attached.');
          })
        }
      />
      {uploadOpen &&
        createPortal(
          <DocumentUploadDialog
            categories={categories}
            reading={reading}
            error={error}
            onClose={() => {
              if (!reading) {
                setUploadOpen(false);
                setError('');
              }
            }}
            onUpload={(file, category) => void upload(file, category)}
          />,
          document.body,
        )}
      {!uploadOpen && error && (
        <span className="field-error" role="alert">
          {error}
        </span>
      )}
    </section>
  );
}

export function DocumentUploadDialog({
  categories,
  reading = false,
  error = '',
  onClose,
  onUpload,
}: {
  categories: string[];
  reading?: boolean;
  error?: string;
  onClose: () => void;
  onUpload: (file: File, category: string) => void;
}) {
  const [category, setCategory] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [validation, setValidation] = useState('');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (!category || !categories.includes(category)) {
      setValidation('Select a document category.');
      return;
    }
    if (!file) {
      setValidation('Attach a document to upload.');
      return;
    }
    setValidation('');
    onUpload(file, category);
  }

  return (
    <Dialog
      open
      variant="form"
      title="Upload document"
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <form className="q-form q-form-embedded" onSubmit={submit}>
        <div className="q-form-fields">
          <Select
            label="Document category *"
            options={categories.map((value) => ({ value, label: value }))}
            value={category}
            onChange={setCategory}
            disabled={reading || !categories.length}
          />
          {!categories.length && <p role="status">Add a document category in Settings first.</p>}
          <div className="q-field">
            <label htmlFor="document-upload-file">Document * </label>
            <input
              id="document-upload-file"
              type="file"
              required
              disabled={reading}
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
            <small>Maximum file size 1 MB.</small>
          </div>
          {(validation || error) && (
            <span className="field-error" role="alert">
              {validation || error}
            </span>
          )}
        </div>
        <div className="q-form-actions">
          <button type="button" className="q-button" disabled={reading} onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            className="q-button q-primary"
            disabled={reading || !categories.length}
          >
            {reading ? 'Uploading…' : 'Upload'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
