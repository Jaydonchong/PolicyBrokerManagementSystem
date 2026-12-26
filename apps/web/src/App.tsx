import { ConfirmationDialog, Dialog, DocumentList, EnumEditor, Select } from '@qbe/ui';
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { Link, Navigate, NavLink, useLocation, useNavigate } from 'react-router-dom';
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
import { optionGroups, optionKeys } from './data/optionValues';
import { loadPrototypeData, savePrototypeData } from './data/storage';
import {
  isSettingsSection,
  pageFromPath,
  pathForPage,
  pathForRecord,
  recordFromPath,
  settingsSections,
  type Page,
} from './navigation';
import { Dashboard } from './screens/Dashboard';
import { EndorsementForm, NewEndorsement } from './screens/EndorsementForm';
import { RecordDetails } from './screens/RecordDetails';
import { RecordForm } from './screens/RecordForm';
import { Records } from './screens/Records';
import { SharedControls } from './screens/SharedControls';

type Mode =
  | { type: 'list' }
  | { type: 'new' }
  | { type: 'edit' | 'endorse' | 'renew' | 'invoice'; id: string };

type PendingDeletion =
  | { type: 'record'; record: InsuranceRecord }
  | { type: 'document'; ownerId: string; id: string; name: string };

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
        other.change?.customerId?.old === record.id ||
        other.change?.customerId?.new === record.id ||
        other.items?.some((item) => item.type !== 'DISCOUNTS' && item.referenceId === record.id)),
  );
}

export function App() {
  const [data, setData] = useState(loadPrototypeData);
  const dataRef = useRef(data);
  const location = useLocation();
  const navigateTo = useNavigate();
  const page = pageFromPath(location.pathname);
  const recordRoute = recordFromPath(location.pathname);
  const [mode, setMode] = useState<Mode>({ type: 'list' });
  const [notice, setNotice] = useState('');
  const [documentOwner, setDocumentOwner] = useState<string | null>(null);
  const [pendingDeletion, setPendingDeletion] = useState<PendingDeletion | null>(null);

  const resetPageView = useCallback(() => {
    setMode({ type: 'list' });
    setPendingDeletion(null);
    setNotice('');
  }, [setPendingDeletion]);

  useEffect(() => {
    window.addEventListener('popstate', resetPageView);
    return () => window.removeEventListener('popstate', resetPageView);
  }, [resetPageView]);

  function handlePageLinkClick(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.button === 0 &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey
    ) {
      resetPageView();
    }
  }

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

  function updateRecord(
    record: InsuranceRecord,
    customer?: InsuranceRecord,
    related: InsuranceRecord[] = [],
  ): boolean {
    return commit((previous) => ({
      ...previous,
      records: [
        ...(previous.records.some((item) => item.id === record.id)
          ? previous.records.map((item) => (item.id === record.id ? record : item))
          : [...previous.records, record]),
        ...(customer ? [customer] : []),
        ...related,
      ],
    }));
  }

  function navigate(next: Page) {
    resetPageView();
    navigateTo(pathForPage(next));
  }

  function viewRecord(record: InsuranceRecord) {
    resetPageView();
    navigateTo(pathForRecord(record));
  }

  function createInvoice(record: InsuranceRecord) {
    setNotice('');
    setMode({ type: 'invoice', id: record.id });
  }

  function saveRecord(
    record: InsuranceRecord,
    customer?: InsuranceRecord,
    related?: InsuranceRecord[],
  ) {
    if (updateRecord(record, customer, related)) {
      setMode({ type: 'list' });
      navigateTo(pathForRecord(record));
    }
  }

  function requestDeleteRecord(record: InsuranceRecord) {
    if (isReferenced(record, dataRef.current.records)) {
      setNotice('This record is linked to another record. Remove the link before deleting.');
      return;
    }
    setPendingDeletion({ type: 'record', record });
  }

  function deleteRecord(record: InsuranceRecord) {
    if (isReferenced(record, dataRef.current.records)) {
      setNotice('This record is linked to another record. Remove the link before deleting.');
      return;
    }
    if (
      commit((previous) => ({
        ...previous,
        records: previous.records.filter((item) => item.id !== record.id),
      }))
    ) {
      setMode({ type: 'list' });
      navigateTo(pathForPage(record.kind));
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
    if (!owner) return;
    updateRecord({
      ...owner,
      documents: owner.documents?.filter((document) => document.id !== id),
    });
  }

  function requestRemoveDocument(ownerId: string, id: string) {
    const document = dataRef.current.records
      .find((record) => record.id === ownerId)
      ?.documents?.find((item) => item.id === id);
    if (document) setPendingDeletion({ type: 'document', ownerId, id, name: document.name });
  }

  function downloadDocument(ownerId: string, id: string) {
    const document = dataRef.current.records
      .find((record) => record.id === ownerId)
      ?.documents?.find((item) => item.id === id);
    if (!document?.dataUrl) {
      setNotice('Sample metadata only. No file is attached.');
      return;
    }
    const link = window.document.createElement('a');
    link.href = document.dataUrl;
    link.download = document.name;
    link.click();
  }

  function confirmDeletion() {
    if (!pendingDeletion) return;
    setPendingDeletion(null);
    if (pendingDeletion.type === 'record') deleteRecord(pendingDeletion.record);
    else removeDocument(pendingDeletion.ownerId, pendingDeletion.id);
  }

  function reset() {
    if (!window.confirm('Replace all saved data with the sample data?')) return;
    if (commit(() => createSeedData())) {
      setMode({ type: 'list' });
      if (recordRoute) navigateTo(pathForPage(recordRoute.kind));
      setDocumentOwner(null);
      setPendingDeletion(null);
      setNotice('Sample data restored.');
    }
  }

  const current = recordRoute
    ? data.records.find(
        (record) => record.id === recordRoute.id && record.kind === recordRoute.kind,
      )
    : undefined;
  const owner = data.records.find((record) => record.id === documentOwner);
  const invoiceSource =
    mode.type === 'invoice' ? data.records.find((record) => record.id === mode.id) : undefined;
  const documentOwners = data.records.filter((record) =>
    ['customers', 'quotes', 'policies', 'invoices', 'endorsements'].includes(record.kind),
  );
  const entityPage = entityKinds.includes(page as EntityKind) ? (page as EntityKind) : null;

  if (location.pathname === '/') return <Navigate to="/dashboard" replace />;
  if (location.pathname === '/settings' || location.pathname === '/settings/') {
    return <Navigate to={pathForPage('companies')} replace />;
  }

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
            <NavLink end caseSensitive to={pathForPage('dashboard')} onClick={handlePageLinkClick}>
              Dashboard
            </NavLink>
          </div>
          <div className="nav-group" role="group" aria-label="Records">
            {entityKinds
              .filter((kind) => !isSettingsSection(kind))
              .map((kind) => (
                <NavLink
                  caseSensitive
                  key={kind}
                  to={pathForPage(kind)}
                  onClick={handlePageLinkClick}
                >
                  {entityLabels[kind].plural}
                </NavLink>
              ))}
          </div>
          <div className="nav-group nav-actions" role="group" aria-label="Configuration">
            <Link
              to={pathForPage('companies')}
              aria-current={isSettingsSection(page) ? 'page' : undefined}
              onClick={handlePageLinkClick}
            >
              Settings
            </Link>
            <button className="reset-button" type="button" onClick={reset}>
              Reset sample data
            </button>
          </div>
        </nav>
      </header>
      <main className="main-content">
        {notice && mode.type !== 'new' && (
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
                <NavLink
                  caseSensitive
                  key={section}
                  to={pathForPage(section)}
                  onClick={handlePageLinkClick}
                >
                  {section === 'options' ? 'Option values' : entityLabels[section].plural}
                </NavLink>
              ))}
            </nav>
          )}
          <div className={isSettingsSection(page) ? 'settings-content' : undefined}>
            {page === 'dashboard' && (
              <Dashboard data={data} onPolicies={() => navigate('policies')} />
            )}
            {page === null && (
              <section className="screen">
                <h1>Page not found</h1>
                <p>The requested page does not exist.</p>
                <div>
                  <Link
                    className="q-button q-primary"
                    to={pathForPage('dashboard')}
                    onClick={handlePageLinkClick}
                  >
                    Go to dashboard
                  </Link>
                </div>
              </section>
            )}
            {entityPage && !recordRoute && (mode.type === 'list' || mode.type === 'new') && (
              <>
                <Records
                  key={entityPage}
                  kind={entityPage}
                  records={data.records}
                  optionValues={data.optionValues}
                  onNew={() => {
                    setNotice('');
                    setMode({ type: 'new' });
                  }}
                  onView={viewRecord}
                  onCreateInvoice={createInvoice}
                />
                <Dialog
                  open={mode.type === 'new'}
                  onOpenChange={(open) => {
                    if (!open) {
                      setNotice('');
                      setMode({ type: 'list' });
                    }
                  }}
                  title={'New ' + entityLabels[entityPage].singular.toLowerCase()}
                  description={
                    notice ? (
                      <span className="q-error" role="alert">
                        {notice}
                      </span>
                    ) : undefined
                  }
                >
                  {mode.type === 'new' && entityPage === 'endorsements' && (
                    <NewEndorsement
                      records={data.records}
                      optionValues={data.optionValues}
                      onSave={saveRecord}
                      onCancel={() => {
                        setNotice('');
                        setMode({ type: 'list' });
                      }}
                    />
                  )}
                  {mode.type === 'new' && entityPage !== 'endorsements' && (
                    <RecordForm
                      key="new"
                      kind={entityPage}
                      records={data.records}
                      optionValues={data.optionValues}
                      onSave={saveRecord}
                      onCancel={() => {
                        setNotice('');
                        setMode({ type: 'list' });
                      }}
                      embedded
                    />
                  )}
                </Dialog>
              </>
            )}
            {mode.type === 'invoice' && invoiceSource && (
              <section className="screen">
                <RecordForm
                  key={invoiceSource.id}
                  kind="invoices"
                  invoiceFor={invoiceSource}
                  records={data.records}
                  optionValues={data.optionValues}
                  onSave={saveRecord}
                  onCancel={() => {
                    setNotice('');
                    setMode({ type: 'list' });
                  }}
                />
              </section>
            )}
            {entityPage && mode.type === 'edit' && current && (
              <section className="screen">
                <RecordForm
                  key={current?.id ?? 'new'}
                  kind={entityPage}
                  record={current}
                  records={data.records}
                  optionValues={data.optionValues}
                  onSave={saveRecord}
                  onCancel={() => setMode({ type: 'list' })}
                />
              </section>
            )}
            {entityPage === 'policies' && mode.type === 'endorse' && current && (
              <section className="screen">
                <EndorsementForm
                  policy={current}
                  records={data.records}
                  optionValues={data.optionValues}
                  onSave={saveRecord}
                  onCancel={() => {
                    setNotice('');
                    setMode({ type: 'list' });
                  }}
                />
              </section>
            )}
            {recordRoute && !current && (
              <section className="screen">
                <h1>Record not found</h1>
                <p>The requested record does not exist in this browser.</p>
                <Link
                  className="q-button"
                  to={pathForPage(recordRoute.kind)}
                  onClick={handlePageLinkClick}
                >
                  {entityLabels[recordRoute.kind].plural}
                </Link>
              </section>
            )}
            {recordRoute && (mode.type === 'list' || mode.type === 'renew') && current && (
              <RecordDetails
                record={current}
                records={data.records}
                optionValues={data.optionValues}
                onBack={() => {
                  navigate(current.kind);
                }}
                onViewRecord={viewRecord}
                onCreateInvoice={createInvoice}
                onEdit={() => {
                  setNotice('');
                  setMode({ type: 'edit', id: current.id });
                }}
                onCreateEndorsement={() => {
                  setNotice('');
                  setMode({ type: 'endorse', id: current.id });
                }}
                onRenew={() => {
                  setNotice('');
                  setMode({ type: 'renew', id: current.id });
                }}
                onDelete={() => requestDeleteRecord(current)}
                onRemoveDocument={(id) => requestRemoveDocument(current.id, id)}
                onDownloadDocument={(id) => downloadDocument(current.id, id)}
              />
            )}
            {mode.type === 'renew' && current?.kind === 'policies' && current.id === mode.id && (
              <Dialog
                open
                title="New policy"
                onOpenChange={(open) => {
                  if (!open) {
                    setNotice('');
                    setMode({ type: 'list' });
                  }
                }}
                description={
                  notice ? (
                    <span className="q-error" role="alert">
                      {notice}
                    </span>
                  ) : undefined
                }
              >
                <RecordForm
                  kind="policies"
                  renewalOf={current}
                  records={data.records}
                  optionValues={data.optionValues}
                  onSave={saveRecord}
                  onCancel={() => {
                    setNotice('');
                    setMode({ type: 'list' });
                  }}
                  embedded
                />
              </Dialog>
            )}
            {page === 'options' && (
              <section className="screen">
                <h1>Option values</h1>
                <p>Removing an option preserves values on existing records.</p>
                {optionKeys.map((key) => (
                  <section className="q-surface control-example" key={key}>
                    <h2>{optionGroups[key].label}</h2>
                    <EnumEditor
                      options={data.optionValues[key].map((value) => ({ value, label: value }))}
                      onAdd={(label) =>
                        commit((previous) => ({
                          ...previous,
                          optionValues: {
                            ...previous.optionValues,
                            [key]: [...new Set([...previous.optionValues[key], label])],
                          },
                        }))
                      }
                      onRemove={(value) =>
                        commit((previous) => ({
                          ...previous,
                          optionValues: {
                            ...previous.optionValues,
                            [key]: previous.optionValues[key].filter((option) => option !== value),
                          },
                        }))
                      }
                    />
                  </section>
                ))}
              </section>
            )}
            {page === 'documents' && (
              <section className="screen">
                <h1>Documents</h1>
                <div className="q-surface control-example">
                  <Select
                    label="Record"
                    value={documentOwner}
                    onChange={setDocumentOwner}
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
                        onRemove={(id) => requestRemoveDocument(owner.id, id)}
                        onDownload={(id) => downloadDocument(owner.id, id)}
                      />
                    </>
                  )}
                </div>
              </section>
            )}
            {page === 'controls' && <SharedControls records={data.records} />}
          </div>
        </div>
      </main>
      <ConfirmationDialog
        open={pendingDeletion !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDeletion(null);
        }}
        title={pendingDeletion?.type === 'record' ? 'Delete record?' : 'Remove document?'}
        description={
          pendingDeletion?.type === 'record'
            ? `Delete ${pendingDeletion.record.name} and its documents from this browser?`
            : pendingDeletion?.type === 'document'
              ? `Remove ${pendingDeletion.name} from this browser?`
              : ''
        }
        confirmLabel={pendingDeletion?.type === 'record' ? 'Delete record' : 'Remove document'}
        onConfirm={confirmDeletion}
      />
    </div>
  );
}
