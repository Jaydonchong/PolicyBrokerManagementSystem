import { DocumentList, EnumEditor, Select } from '@qbe/ui';
import { useEffect, useRef, useState } from 'react';
import {
  entityKinds,
  entityLabels,
  DEMO_DATE,
  type EntityKind,
  type InsuranceRecord,
  type PrototypeData,
  type StoredDocument,
} from './data/model';
import { createSeedData } from './data/seed';
import { loadPrototypeData, savePrototypeData } from './data/storage';
import {
  hashForPage,
  isSettingsSection,
  pageFromHash,
  settingsSections,
  type Page,
} from './navigation';
import { Dashboard } from './screens/Dashboard';
import { RecordDetails } from './screens/RecordDetails';
import { RecordForm } from './screens/RecordForm';
import { Records } from './screens/Records';
import { SharedControls } from './screens/SharedControls';

type Mode = { type: 'list' } | { type: 'new' } | { type: 'view' | 'edit'; id: string };

function readDocument(file: File): Promise<StoredDocument> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve({
        id: crypto.randomUUID(),
        name: file.name,
        kind: file.type || 'File',
        sizeBytes: file.size,
        addedAt: DEMO_DATE,
        dataUrl: String(reader.result),
      });
    reader.onerror = () => reject(new Error('The file could not be read.'));
    reader.readAsDataURL(file);
  });
}

function isReferenced(record: InsuranceRecord, records: InsuranceRecord[]): boolean {
  return records.some(
    (other) =>
      other.id !== record.id &&
      ([
        other.customerId,
        other.companyId,
        other.supplierId,
        other.policyId,
        other.rootPolicyId,
        other.createdBy,
        other.securedBy,
      ].includes(record.id) ||
        other.items?.some((item) => item.type !== 'DISCOUNTS' && item.referenceId === record.id)),
  );
}

export function App() {
  const [data, setData] = useState(loadPrototypeData);
  const dataRef = useRef(data);
  const [page, setPage] = useState<Page>(() => pageFromHash(window.location.hash));
  const [mode, setMode] = useState<Mode>({ type: 'list' });
  const [notice, setNotice] = useState('');
  const [documentOwner, setDocumentOwner] = useState<string | null>(null);
  const [openedDocument, setOpenedDocument] = useState<string | null>(null);

  useEffect(() => {
    function onHashChange() {
      setPage(pageFromHash(window.location.hash));
      setMode({ type: 'list' });
      setOpenedDocument(null);
      setNotice('');
    }
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  function commit(update: (previous: PrototypeData) => PrototypeData): boolean {
    const next = update(dataRef.current);
    if (!savePrototypeData(next)) {
      setNotice('Changes could not be saved. Browser storage may be full or unavailable.');
      return false;
    }
    dataRef.current = next;
    setData(next);
    setNotice('Changes saved in this browser.');
    return true;
  }

  function updateRecord(record: InsuranceRecord): boolean {
    return commit((previous) => ({
      ...previous,
      records: previous.records.some((item) => item.id === record.id)
        ? previous.records.map((item) => (item.id === record.id ? record : item))
        : [...previous.records, record],
    }));
  }

  function navigate(next: Page) {
    setPage(next);
    setMode({ type: 'list' });
    setOpenedDocument(null);
    setNotice('');
    const hash = hashForPage(next);
    if (window.location.hash !== hash) window.location.hash = hash;
  }

  function saveRecord(record: InsuranceRecord) {
    if (updateRecord(record)) setMode({ type: 'view', id: record.id });
  }

  function deleteRecord(record: InsuranceRecord) {
    if (isReferenced(record, dataRef.current.records)) {
      setNotice('This record is linked to another record. Remove the link before deleting.');
      return;
    }
    if (!window.confirm('Delete ' + record.name + ' and its documents from this browser?')) return;
    if (
      commit((previous) => ({
        ...previous,
        records: previous.records.filter((item) => item.id !== record.id),
      }))
    ) {
      setMode({ type: 'list' });
      setOpenedDocument(null);
    }
  }

  async function addDocuments(ownerId: string, files: File[]) {
    if (!files.length) return;
    if (files.some((file) => file.size > 1024 * 1024)) {
      setNotice('Each document must be 1 MB or smaller.');
      return;
    }
    try {
      const documents = await Promise.all(files.map(readDocument));
      const owner = dataRef.current.records.find((record) => record.id === ownerId);
      if (owner) updateRecord({ ...owner, documents: [...(owner.documents ?? []), ...documents] });
    } catch {
      setNotice('A document could not be read.');
    }
  }

  function removeDocument(ownerId: string, id: string) {
    const owner = dataRef.current.records.find((record) => record.id === ownerId);
    if (!owner || !window.confirm('Remove this document from the browser?')) return;
    if (
      updateRecord({
        ...owner,
        documents: owner.documents?.filter((document) => document.id !== id),
      })
    )
      setOpenedDocument(null);
  }

  function reset() {
    if (!window.confirm('Replace all saved data with the sample data?')) return;
    if (commit(() => createSeedData())) {
      setMode({ type: 'list' });
      setDocumentOwner(null);
      setOpenedDocument(null);
      setNotice('Sample data restored.');
    }
  }

  const current = 'id' in mode ? data.records.find((record) => record.id === mode.id) : undefined;
  const owner = data.records.find((record) => record.id === documentOwner);
  const documentOwners = data.records.filter((record) =>
    ['customers', 'quotes', 'policies', 'invoices', 'endorsements'].includes(record.kind),
  );
  const entityPage = entityKinds.includes(page as EntityKind) ? (page as EntityKind) : null;

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            Q
          </span>
          <strong>QBE Insurance</strong>
        </div>
        <nav aria-label="Main navigation">
          <div className="nav-group" role="group" aria-label="Workspace">
            <button
              className={page === 'overview' ? 'nav-active' : ''}
              aria-current={page === 'overview' ? 'page' : undefined}
              type="button"
              onClick={() => navigate('overview')}
            >
              Overview
            </button>
          </div>
          <div className="nav-group" role="group" aria-label="Records">
            {entityKinds
              .filter((kind) => !isSettingsSection(kind))
              .map((kind) => (
                <button
                  key={kind}
                  className={page === kind ? 'nav-active' : ''}
                  aria-current={page === kind ? 'page' : undefined}
                  type="button"
                  onClick={() => navigate(kind)}
                >
                  {entityLabels[kind].plural}
                </button>
              ))}
          </div>
          <div className="nav-group" role="group" aria-label="Configuration">
            {(
              [
                ['documents', 'Documents'],
                ['controls', 'Shared controls'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                className={page === key ? 'nav-active' : ''}
                aria-current={page === key ? 'page' : undefined}
                type="button"
                onClick={() => navigate(key)}
              >
                {label}
              </button>
            ))}
            <button
              className={isSettingsSection(page) ? 'nav-active' : ''}
              aria-current={isSettingsSection(page) ? 'page' : undefined}
              type="button"
              onClick={() => navigate('companies')}
            >
              Settings
            </button>
          </div>
          <button className="reset-button" type="button" onClick={reset}>
            Reset sample data
          </button>
        </nav>
      </header>
      <main className="main-content">
        <div className="topbar">
          <span>{isSettingsSection(page) ? 'Settings' : 'Insurance operations'}</span>
        </div>
        {notice && (
          <div className="notice" role="status">
            <span>{notice}</span>
            <button className="q-link-button" type="button" onClick={() => setNotice('')}>
              Dismiss
            </button>
          </div>
        )}
        <div className={isSettingsSection(page) ? 'settings-layout' : undefined}>
          {isSettingsSection(page) && (
            <nav className="settings-nav" aria-label="Settings sections">
              <span className="eyebrow">Sections</span>
              {settingsSections.map((section) => (
                <button
                  key={section}
                  type="button"
                  className={page === section ? 'nav-active' : ''}
                  aria-current={page === section ? 'page' : undefined}
                  onClick={() => navigate(section)}
                >
                  {section === 'options' ? 'Option values' : entityLabels[section].plural}
                </button>
              ))}
            </nav>
          )}
          <div className={isSettingsSection(page) ? 'settings-content' : undefined}>
            {page === 'overview' && (
              <Dashboard data={data} onPolicies={() => navigate('policies')} />
            )}
            {entityPage && mode.type === 'list' && (
              <Records
                key={entityPage}
                kind={entityPage}
                records={data.records}
                onNew={() => {
                  setNotice('');
                  setMode({ type: 'new' });
                }}
                onView={(record) => {
                  setNotice('');
                  setOpenedDocument(null);
                  setMode({ type: 'view', id: record.id });
                }}
              />
            )}
            {entityPage && (mode.type === 'new' || (mode.type === 'edit' && current)) && (
              <section className="screen">
                <RecordForm
                  key={current?.id ?? 'new'}
                  kind={entityPage}
                  record={current}
                  records={data.records}
                  followUpOptions={data.followUpOptions}
                  onSave={saveRecord}
                  onCancel={() =>
                    setMode(current ? { type: 'view', id: current.id } : { type: 'list' })
                  }
                />
              </section>
            )}
            {entityPage && mode.type === 'view' && current && (
              <RecordDetails
                record={current}
                records={data.records}
                onBack={() => {
                  setMode({ type: 'list' });
                  setOpenedDocument(null);
                }}
                onEdit={() => {
                  setNotice('');
                  setMode({ type: 'edit', id: current.id });
                }}
                onDelete={() => deleteRecord(current)}
                onAddDocuments={(files) => void addDocuments(current.id, files)}
                onRemoveDocument={(id) => removeDocument(current.id, id)}
                onOpenDocument={setOpenedDocument}
                openedDocument={current.documents?.find(
                  (document) => document.id === openedDocument,
                )}
                onCloseDocument={() => setOpenedDocument(null)}
              />
            )}
            {page === 'options' && (
              <section className="screen">
                <div className="screen-heading">
                  <div>
                    <span className="eyebrow">Configuration</span>
                    <h1>Option values</h1>
                    <p>Manage the follow-up options available on quotes.</p>
                  </div>
                </div>
                <div className="q-surface control-example">
                  <h2>Quote follow-up</h2>
                  <p>Removing an option preserves values on existing records.</p>
                  <EnumEditor
                    options={data.followUpOptions.map((value) => ({ value, label: value }))}
                    onAdd={(label) =>
                      commit((previous) => ({
                        ...previous,
                        followUpOptions: [...new Set([...previous.followUpOptions, label])],
                      }))
                    }
                    onRemove={(value) =>
                      commit((previous) => ({
                        ...previous,
                        followUpOptions: previous.followUpOptions.filter(
                          (option) => option !== value,
                        ),
                      }))
                    }
                  />
                </div>
              </section>
            )}
            {page === 'documents' && (
              <section className="screen">
                <div className="screen-heading">
                  <div>
                    <span className="eyebrow">Records</span>
                    <h1>Documents</h1>
                    <p>Manage documents attached to a record. Files are limited to 1 MB each.</p>
                  </div>
                </div>
                <div className="q-surface control-example">
                  <Select
                    label="Record"
                    value={documentOwner}
                    onChange={(value) => {
                      setDocumentOwner(value);
                      setOpenedDocument(null);
                    }}
                    searchable
                    options={documentOwners.map((record) => ({
                      value: record.id,
                      label:
                        entityLabels[record.kind].singular +
                        ' · ' +
                        record.reference +
                        ' · ' +
                        record.name,
                    }))}
                  />
                  {owner && (
                    <>
                      <DocumentList
                        documents={owner.documents ?? []}
                        onAdd={(files) => void addDocuments(owner.id, files)}
                        onRemove={(id) => removeDocument(owner.id, id)}
                        onOpen={setOpenedDocument}
                      />
                      {owner.documents
                        ?.filter((document) => document.id === openedDocument)
                        .map((document) => (
                          <div className="document-preview" key={document.id}>
                            <strong>{document.name}</strong>
                            {document.dataUrl ? (
                              <a href={document.dataUrl} download={document.name}>
                                Download file
                              </a>
                            ) : (
                              <span>Sample metadata only. No file is attached.</span>
                            )}
                            <button
                              className="q-button"
                              type="button"
                              onClick={() => setOpenedDocument(null)}
                            >
                              Close preview
                            </button>
                          </div>
                        ))}
                    </>
                  )}
                </div>
              </section>
            )}
            {page === 'controls' && <SharedControls records={data.records} />}
          </div>
        </div>
      </main>
    </div>
  );
}
