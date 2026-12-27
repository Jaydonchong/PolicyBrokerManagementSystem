import { ConfirmationDialog, Dialog, DocumentList, EnumEditor, Select } from '@qbe/ui';
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { Link, Navigate, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  entityKinds,
  entityLabels,
  DELETED_STATUS,
  type EntityKind,
  type InsuranceRecord,
  type Payment,
  type PrototypeData,
} from './data/model';
import { downloadStoredDocument, downloadStoredDocuments, readDocuments } from './data/documents';
import { createSeedData } from './data/seed';
import { auditEvent, auditRecordUpdate } from './data/audit';
import { reconcileEndorsement } from './data/policyEndorsements';
import { deletionMetadata } from './data/deletionMetadata';
import { CurrentUserContext } from './data/CurrentUserContext';
import { isMockUserId } from './data/currentUser';
import { insuranceClassColor, optionGroups, optionKeys } from './data/optionValues';
import {
  clearLogin,
  loadLogin,
  loadPrototypeData,
  saveLogin,
  savePrototypeData,
} from './data/storage';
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
import { Login } from './screens/Login';
import { EndorsementForm, NewEndorsement } from './screens/EndorsementForm';
import { RecordDetails } from './screens/RecordDetails';
import { PaymentForm } from './screens/PaymentForm';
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

export function App() {
  const [loginId, setLoginId] = useState(loadLogin);
  const [data, setData] = useState(loadPrototypeData);
  const loggedInUser = data.records.find(
    (record) => record.kind === 'users' && record.id === loginId,
  );
  const dataRef = useRef(data);
  const location = useLocation();
  const navigateTo = useNavigate();
  const page = pageFromPath(location.pathname);
  const recordRoute = recordFromPath(location.pathname);
  const [mode, setMode] = useState<Mode>({ type: 'list' });
  const [notice, setNotice] = useState('');
  const [saveToast, setSaveToast] = useState(0);
  const [documentOwner, setDocumentOwner] = useState<string | null>(null);
  const [paymentInvoiceId, setPaymentInvoiceId] = useState<string | null>(null);
  const [pendingDeletion, setPendingDeletion] = useState<PendingDeletion | null>(null);

  const resetPageView = useCallback(() => {
    setMode({ type: 'list' });
    setPendingDeletion(null);
    setPaymentInvoiceId(null);
    setNotice('');
  }, [setPendingDeletion, setPaymentInvoiceId, setNotice]);

  useEffect(() => {
    window.addEventListener('popstate', resetPageView);
    return () => window.removeEventListener('popstate', resetPageView);
  }, [resetPageView]);

  useEffect(() => {
    if (!saveToast) return;
    const timeout = window.setTimeout(() => setSaveToast(0), 4000);
    return () => window.clearTimeout(timeout);
  }, [saveToast]);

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
    setNotice('');
    setSaveToast((previous) => previous + 1);
    return true;
  }

  function updateRecord(
    record: InsuranceRecord,
    customer?: InsuranceRecord,
    related: InsuranceRecord[] = [],
    renewedFrom?: string,
  ): boolean {
    if (!loginId) return false;
    return commit((previous) => {
      const updates = [record, ...(customer ? [customer] : []), ...related];
      const byId = new Map(updates.map((item) => [item.id, item]));
      const existingIds = new Set(previous.records.map((item) => item.id));
      const records = reconcileEndorsement(
        previous.records,
        [
          ...previous.records.map((item) => byId.get(item.id) ?? item),
          ...updates.filter((item) => !existingIds.has(item.id)),
        ],
        record.id,
      );
      const previousById = new Map(previous.records.map((item) => [item.id, item]));
      const events = records.flatMap((updated) => {
        const old = previousById.get(updated.id);
        return old === updated ? [] : auditRecordUpdate(old, updated, loginId);
      });
      return {
        ...previous,
        records,
        auditEvents: [
          ...(previous.auditEvents ?? []),
          ...events,
          ...(renewedFrom
            ? [auditEvent(renewedFrom, loginId, 'Renewed', { linkedResourceId: record.id })]
            : []),
        ],
      };
    });
  }

  function navigate(next: Page) {
    resetPageView();
    navigateTo(pathForPage(next));
  }

  function logOut() {
    clearLogin();
    setLoginId(null);
    resetPageView();
    setDocumentOwner(null);
    navigateTo('/login', { replace: true });
  }

  function viewRecord(record: InsuranceRecord) {
    resetPageView();
    navigateTo(pathForRecord(record));
  }

  function createInvoice(record: InsuranceRecord) {
    setNotice('');
    setMode({ type: 'invoice', id: record.id });
  }

  function createPayment(record: InsuranceRecord) {
    setNotice('');
    setPaymentInvoiceId(record.id);
  }

  function savePayment(payment: Payment) {
    const invoice = dataRef.current.records.find(
      (record) => record.kind === 'invoices' && record.id === paymentInvoiceId,
    );
    if (!invoice) return;
    if (updateRecord({ ...invoice, payments: [...(invoice.payments ?? []), payment] })) {
      setPaymentInvoiceId(null);
    }
  }

  function saveRecord(
    record: InsuranceRecord,
    customer?: InsuranceRecord,
    related?: InsuranceRecord[],
  ) {
    if (updateRecord(record, customer, related, mode.type === 'renew' ? mode.id : undefined)) {
      setMode({ type: 'list' });
      navigateTo(pathForRecord(record));
    }
  }

  function requestDeleteRecord(record: InsuranceRecord) {
    if (isMockUserId(record.id)) {
      setNotice('A mock login user cannot be deleted.');
      return;
    }
    setPendingDeletion({ type: 'record', record });
  }

  function deleteRecord(record: InsuranceRecord) {
    const metadata = deletionMetadata(new Date());
    if (
      commit((previous) => {
        const records = reconcileEndorsement(
          previous.records,
          previous.records.map((item) =>
            item.id === record.id ? { ...item, status: DELETED_STATUS, ...metadata } : item,
          ),
          record.id,
        );
        const previousById = new Map(previous.records.map((item) => [item.id, item]));
        const relatedEvents = loginId
          ? records.flatMap((updated) => {
              const old = previousById.get(updated.id);
              return old === updated || updated.id === record.id
                ? []
                : auditRecordUpdate(old, updated, loginId);
            })
          : [];
        return {
          ...previous,
          records,
          auditEvents: [
            ...(previous.auditEvents ?? []),
            ...relatedEvents,
            ...(loginId
              ? [{ ...auditEvent(record.id, loginId, 'Deleted'), date: metadata.deletedAt }]
              : []),
          ],
        };
      })
    ) {
      setMode({ type: 'list' });
      navigateTo(pathForPage(record.kind));
    }
  }

  async function addDocuments(ownerId: string, files: File[]) {
    if (!files.length || !loginId) return;
    try {
      const documents = await readDocuments(files, loginId);
      const owner = dataRef.current.records.find((record) => record.id === ownerId);
      if (owner) updateRecord({ ...owner, documents: [...(owner.documents ?? []), ...documents] });
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'A document could not be read.');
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
    if (!document || !downloadStoredDocument(document)) {
      setNotice('Sample metadata only. No file is attached.');
    }
  }

  function downloadAllDocuments(ownerId: string) {
    const documents =
      dataRef.current.records.find((record) => record.id === ownerId)?.documents ?? [];
    const { missing } = downloadStoredDocuments(documents);
    if (missing) setNotice(`${missing} document(s) had no attached file and were skipped.`);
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

  if (!loggedInUser) {
    if (location.pathname !== '/login') {
      return (
        <Navigate
          to="/login"
          replace
          state={{ returnTo: location.pathname + location.search + location.hash }}
        />
      );
    }
    return (
      <Login
        onLogin={(userId) => {
          saveLogin(userId);
          setLoginId(userId);
          const returnTo = location.state?.returnTo;
          navigateTo(
            typeof returnTo === 'string' && returnTo.startsWith('/') && !returnTo.startsWith('//')
              ? returnTo
              : '/dashboard',
            { replace: true },
          );
        }}
      />
    );
  }
  if (location.pathname === '/login') return <Navigate to="/dashboard" replace />;
  if (location.pathname === '/') return <Navigate to="/dashboard" replace />;
  if (location.pathname === '/settings' || location.pathname === '/settings/') {
    return <Navigate to={pathForPage('companies')} replace />;
  }

  return (
    <CurrentUserContext.Provider value={loggedInUser}>
      <div className="app-shell">
        <header className="app-header">
          <Link className="brand" to={pathForPage('dashboard')} onClick={handlePageLinkClick}>
            <span className="brand-mark" aria-hidden="true">
              Q
            </span>
            <strong>QBE Insurance</strong>
          </Link>
          <nav aria-label="Main navigation">
            <div className="nav-group" role="group" aria-label="Records">
              {entityKinds
                .filter((kind) => !isSettingsSection(kind) && kind !== 'customers')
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
              <NavLink caseSensitive to={pathForPage('customers')} onClick={handlePageLinkClick}>
                Customers
              </NavLink>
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
          <details
            className="nav-user"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget))
                event.currentTarget.open = false;
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.currentTarget.open = false;
                event.currentTarget.querySelector('summary')?.focus();
              }
            }}
          >
            <summary>
              <span>Logged in as</span>
              <strong>{loggedInUser.name}</strong>
            </summary>
            <div className="nav-user-dropdown">
              <button type="button" onClick={logOut}>
                Log out
              </button>
            </div>
          </details>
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
              {page === 'dashboard' && <Dashboard data={data} />}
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
                    insuranceClassColors={data.insuranceClassColors}
                    onNew={() => {
                      setNotice('');
                      setMode({ type: 'new' });
                    }}
                    onView={viewRecord}
                    onCreateInvoice={createInvoice}
                    onCreatePayment={createPayment}
                    onSecure={updateRecord}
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
                        insuranceClassColors={data.insuranceClassColors}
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
                        insuranceClassColors={data.insuranceClassColors}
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
                    insuranceClassColors={data.insuranceClassColors}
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
                  {current.kind === 'endorsements' &&
                  data.records.some(
                    (item) => item.kind === 'policies' && item.id === current.policyId,
                  ) ? (
                    <EndorsementForm
                      key={current.id}
                      policy={data.records.find(
                        (item) => item.kind === 'policies' && item.id === current.policyId,
                      )!}
                      endorsement={current}
                      records={data.records}
                      optionValues={data.optionValues}
                      insuranceClassColors={data.insuranceClassColors}
                      onSave={saveRecord}
                      onCancel={() => setMode({ type: 'list' })}
                    />
                  ) : (
                    <RecordForm
                      key={current.id}
                      kind={entityPage}
                      record={current}
                      records={data.records}
                      optionValues={data.optionValues}
                      insuranceClassColors={data.insuranceClassColors}
                      onSave={saveRecord}
                      onCancel={() => setMode({ type: 'list' })}
                    />
                  )}
                </section>
              )}
              {entityPage === 'policies' && mode.type === 'endorse' && current && (
                <section className="screen">
                  <EndorsementForm
                    policy={current}
                    records={data.records}
                    optionValues={data.optionValues}
                    insuranceClassColors={data.insuranceClassColors}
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
                  insuranceClassColors={data.insuranceClassColors}
                  onBack={() => {
                    navigate(current.kind);
                  }}
                  onViewRecord={viewRecord}
                  onCreateInvoice={createInvoice}
                  onCreatePayment={createPayment}
                  onCancelInvoice={updateRecord}
                  onCancelQuote={updateRecord}
                  onCancelResource={updateRecord}
                  auditEvents={data.auditEvents}
                  onSecure={updateRecord}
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
                  onAddDocuments={(files) => void addDocuments(current.id, files)}
                  onRemoveDocument={(id) => requestRemoveDocument(current.id, id)}
                  onDownloadDocument={(id) => downloadDocument(current.id, id)}
                  onDownloadAllDocuments={() => downloadAllDocuments(current.id)}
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
                    insuranceClassColors={data.insuranceClassColors}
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
                        colors={
                          key === 'insuranceClass'
                            ? Object.fromEntries(
                                data.optionValues[key].map((value) => [
                                  value,
                                  insuranceClassColor(value, data.insuranceClassColors),
                                ]),
                              )
                            : undefined
                        }
                        onColorChange={
                          key === 'insuranceClass'
                            ? (value, color) =>
                                commit((previous) => ({
                                  ...previous,
                                  insuranceClassColors: {
                                    ...previous.insuranceClassColors,
                                    [value]: color,
                                  },
                                }))
                            : undefined
                        }
                        onAdd={(label, color) =>
                          commit((previous) => ({
                            ...previous,
                            ...(key === 'insuranceClass' && color
                              ? {
                                  insuranceClassColors: {
                                    ...previous.insuranceClassColors,
                                    [label]: color,
                                  },
                                }
                              : {}),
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
                              [key]: previous.optionValues[key].filter(
                                (option) => option !== value,
                              ),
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
                          headingLevel="h2"
                          documents={owner.documents ?? []}
                          creators={data.records.filter((record) => record.kind === 'users')}
                          onAdd={(files) => void addDocuments(owner.id, files)}
                          onRemove={(id) => requestRemoveDocument(owner.id, id)}
                          onDownload={(id) => downloadDocument(owner.id, id)}
                          onDownloadAll={() => downloadAllDocuments(owner.id)}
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
        <Dialog
          open={paymentInvoiceId !== null}
          title="Create payment"
          onOpenChange={(open) => {
            if (!open) {
              setPaymentInvoiceId(null);
              setNotice('');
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
          {paymentInvoiceId && (
            <PaymentForm
              onSave={savePayment}
              onCancel={() => {
                setPaymentInvoiceId(null);
                setNotice('');
              }}
            />
          )}
        </Dialog>
        <ConfirmationDialog
          open={pendingDeletion !== null}
          onOpenChange={(open) => {
            if (!open) setPendingDeletion(null);
          }}
          title={pendingDeletion?.type === 'record' ? 'Delete record?' : 'Remove document?'}
          description={
            pendingDeletion?.type === 'record'
              ? `Mark ${pendingDeletion.record.name} as Deleted? Record details and links will be retained.`
              : pendingDeletion?.type === 'document'
                ? `Remove ${pendingDeletion.name} from this browser?`
                : ''
          }
          confirmLabel={pendingDeletion?.type === 'record' ? 'Delete record' : 'Remove document'}
          onConfirm={confirmDeletion}
        />
        {saveToast > 0 && (
          <div className="save-toast" role="status">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="m8 12 3 3 5-6" />
            </svg>
            <span>Changes saved</span>
            <button type="button" aria-label="Dismiss notification" onClick={() => setSaveToast(0)}>
              ×
            </button>
          </div>
        )}
      </div>
    </CurrentUserContext.Provider>
  );
}
