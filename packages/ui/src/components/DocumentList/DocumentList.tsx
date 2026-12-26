import { useRef } from 'react';
import { TableList, type TableColumn } from '../TableList/TableList';
import './styles.scss';

export interface DocumentItem {
  id: string;
  name: string;
  kind: string;
  sizeBytes: number;
  addedAt: string;
  createdBy?: string;
}

export interface DocumentCreator {
  id: string;
  name: string;
  alias?: string;
}

export interface DocumentListProps {
  documents: DocumentItem[];
  creators?: DocumentCreator[];
  headingLevel?: 'h2' | 'h3';
  onAdd?: (files: File[]) => void;
  onDownloadAll?: () => void;
  onDownload: (id: string) => void;
  onRemove: (id: string) => void;
}

function formatSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

function formatCreatedDate(value: string) {
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (dateOnly) return `${dateOnly[3]}/${dateOnly[2]}/${dateOnly[1]}`;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('en-GB');
}

export function DocumentList({
  documents,
  creators = [],
  headingLevel: Heading,
  onAdd,
  onDownloadAll,
  onDownload,
  onRemove,
}: DocumentListProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const creatorFor = (document: DocumentItem) =>
    creators.find((creator) => creator.id === document.createdBy);
  const columns: TableColumn<DocumentItem>[] = [
    {
      key: 'name',
      label: 'Document',
      sortValue: (document) => document.name,
      render: (document) => <strong>{document.name}</strong>,
    },
    {
      key: 'kind',
      label: 'Type',
      sortValue: (document) => document.kind,
      render: (document) => document.kind,
    },
    {
      key: 'size',
      label: 'Size',
      sortValue: (document) => document.sizeBytes,
      render: (document) => formatSize(document.sizeBytes),
    },
    {
      key: 'createdDate',
      label: 'Created date',
      sortValue: (document) => Date.parse(document.addedAt) || null,
      render: (document) => formatCreatedDate(document.addedAt),
    },
    {
      key: 'createdBy',
      label: 'Created by',
      sortValue: (document) => creatorFor(document)?.name,
      render: (document) => {
        const creator = creatorFor(document);
        if (!creator) return '—';
        return (
          <span className="q-document-creator">
            <span>{creator.name}</span>
            {creator.alias && <small>@{creator.alias.replace(/^@/, '')}</small>}
          </span>
        );
      },
    },
    {
      key: 'actions',
      label: '',
      ariaLabel: 'Actions',
      align: 'right',
      render: (document) => (
        <div className="q-document-actions">
          <button
            className="q-document-icon"
            type="button"
            aria-label={`Download ${document.name}`}
            title="Download"
            onClick={() => onDownload(document.id)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 4v12m-5-5 5 5 5-5M4 16v4h16v-4" />
            </svg>
          </button>
          <button
            className="q-document-icon q-document-remove"
            type="button"
            aria-label={`Remove ${document.name}`}
            title="Remove"
            onClick={() => onRemove(document.id)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 6h18M9 6V4h6v2M6 6l1 14h10l1-14M10 10v6M14 10v6" />
            </svg>
          </button>
        </div>
      ),
    },
  ];
  return (
    <div className="q-document-list">
      {(Heading || onAdd || onDownloadAll) && (
        <div className="q-document-heading">
          {Heading && (
            <div className="q-document-heading-title">
              <Heading>Documents</Heading>
              {documents.length > 0 && (
                <span
                  className="q-chip q-document-count"
                  aria-label={`${documents.length} ${documents.length === 1 ? 'document' : 'documents'}`}
                >
                  {documents.length}
                </span>
              )}
            </div>
          )}
          <div className="q-document-heading-actions">
            {onAdd && (
              <>
                <button
                  className="q-button q-primary"
                  type="button"
                  onClick={() => fileInput.current?.click()}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4" />
                  </svg>
                  Upload
                </button>
                <input
                  ref={fileInput}
                  type="file"
                  hidden
                  multiple
                  onChange={(event) => {
                    const files = Array.from(event.target.files ?? []);
                    event.target.value = '';
                    if (files.length) onAdd(files);
                  }}
                />
              </>
            )}
            {onDownloadAll && (
              <button
                className="q-button"
                type="button"
                disabled={!documents.length}
                onClick={onDownloadAll}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 4v12m-5-5 5 5 5-5M4 16v4h16v-4" />
                </svg>
                Download all
              </button>
            )}
          </div>
        </div>
      )}
      <TableList
        rows={documents}
        columns={columns}
        rowKey={(document) => document.id}
        visibleKeys={columns.map((column) => column.key)}
        onVisibleKeysChange={() => {}}
        showColumnPicker={false}
        showToolbar={false}
        surface={false}
        emptyMessage="No documents added."
      />
    </div>
  );
}
