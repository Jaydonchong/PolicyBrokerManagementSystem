import { useId } from 'react';
import './styles.scss';

export interface DocumentItem {
  id: string;
  name: string;
  kind: string;
  sizeBytes: number;
  addedAt: string;
}

export interface DocumentListProps {
  documents: DocumentItem[];
  onAdd?: (files: File[]) => void;
  onDownload: (id: string) => void;
  onRemove: (id: string) => void;
}

function formatSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

export function DocumentList({ documents, onAdd, onDownload, onRemove }: DocumentListProps) {
  const id = useId();
  return (
    <div className="q-document-list">
      {documents.length === 0 && <div className="q-empty">No documents added.</div>}
      {documents.map((document) => (
        <div className="q-document" key={document.id}>
          <span className="q-file-icon" aria-hidden="true">
            FILE
          </span>
          <div className="q-document-copy">
            <strong>{document.name}</strong>
            <small>
              {document.kind} · {formatSize(document.sizeBytes)} · Added {document.addedAt}
            </small>
          </div>
          <div className="q-document-actions">
            <button className="q-link-button" type="button" onClick={() => onDownload(document.id)}>
              Download
            </button>
            <button className="q-link-button" type="button" onClick={() => onRemove(document.id)}>
              Remove
            </button>
          </div>
        </div>
      ))}
      {onAdd && (
        <>
          <label className="q-upload" htmlFor={id}>
            + Add document
          </label>
          <input
            className="q-sr-only"
            type="file"
            id={id}
            multiple
            onChange={(event) => {
              onAdd(Array.from(event.target.files ?? []));
              event.target.value = '';
            }}
          />
        </>
      )}
    </div>
  );
}
