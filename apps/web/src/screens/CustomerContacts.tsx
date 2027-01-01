import { ConfirmationDialog, Dialog } from '@qbe/ui';
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ulid } from 'ulid';
import { makePrimaryContact, removeCustomerContact } from '../data/customerContacts';
import type { CustomerContact } from '../data/model';
import './CustomerContacts.css';

const contactFields = [
  { key: 'name', label: 'Name' },
  { key: 'email', label: 'Email' },
  { key: 'contactNo', label: 'Contact no.' },
  { key: 'remark', label: 'Remark' },
] as const;

type ContactValues = Omit<CustomerContact, 'id'>;
const emptyContact: ContactValues = { name: '', email: '', contactNo: '', remark: '' };

export function ContactCount({ count }: { count: number }) {
  return (
    <span
      className="q-chip contact-count"
      aria-label={`${count} ${count === 1 ? 'contact' : 'contacts'}`}
    >
      {count}
    </span>
  );
}

function ContactRemark({ remark }: { remark: string }) {
  const id = useId();
  const trigger = useRef<HTMLSpanElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const [position, setPosition] = useState<{
    left: number;
    top: number;
    placement: 'above' | 'below';
    container: Element;
  } | null>(null);
  const open = position !== null;

  function showRemark() {
    window.clearTimeout(closeTimer.current);
    if (!trigger.current) return;
    const bounds = trigger.current.getBoundingClientRect();
    const placement = bounds.top > window.innerHeight / 2 ? 'above' : 'below';
    setPosition({
      left: bounds.left,
      top: placement === 'above' ? bounds.top : bounds.bottom,
      placement,
      container: trigger.current.closest('dialog[open]') ?? document.body,
    });
  }

  function hideRemark() {
    closeTimer.current = window.setTimeout(() => {
      if (document.activeElement !== trigger.current) setPosition(null);
    }, 150);
  }

  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (event.target instanceof Element && event.target.closest('.contact-remark-tooltip'))
        return;
      setPosition(null);
    };
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [open]);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  return (
    <>
      <span
        ref={trigger}
        className="contact-cell-text contact-remark"
        tabIndex={0}
        aria-describedby={open ? id : undefined}
        onMouseEnter={showRemark}
        onMouseLeave={hideRemark}
        onFocus={showRemark}
        onBlur={() => setPosition(null)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setPosition(null);
        }}
      >
        {remark}
      </span>
      {position &&
        createPortal(
          <span
            id={id}
            role="tooltip"
            className="contact-remark-tooltip"
            data-placement={position.placement}
            style={{
              left: `clamp(8px, ${position.left}px, calc(100vw - min(24rem, 100vw - 16px) - 8px))`,
              top: position.top,
            }}
            onMouseEnter={() => window.clearTimeout(closeTimer.current)}
            onMouseLeave={hideRemark}
          >
            {remark}
          </span>,
          position.container,
        )}
    </>
  );
}

function StarIcon({ filled = false }: { filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={filled ? 'filled' : undefined}>
      <path d="m12 3 2.8 5.7 6.3.9-4.55 4.43 1.07 6.26L12 17.34l-5.62 2.95 1.07-6.26L2.9 9.6l6.3-.9z" />
    </svg>
  );
}

function ContactActions({
  name,
  onEdit,
  onRemove,
}: {
  name: string;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const id = useId();
  const menu = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });

  function closeMenu() {
    menu.current?.hidePopover();
    setExpanded(false);
  }

  return (
    <>
      <button
        className="contact-icon-button"
        type="button"
        aria-label={'Actions for ' + name}
        aria-haspopup="menu"
        aria-expanded={expanded}
        popoverTarget={id}
        onClick={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          setPosition({
            left: Math.max(8, Math.min(rect.right - 160, window.innerWidth - 168)),
            top:
              rect.bottom + 90 < window.innerHeight ? rect.bottom + 4 : Math.max(8, rect.top - 90),
          });
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="contact-dots">
          {[5, 12, 19].map((y) => (
            <circle key={y} cx="12" cy={y} r="1.7" />
          ))}
        </svg>
      </button>
      <div
        ref={menu}
        id={id}
        popover="auto"
        role="menu"
        aria-label={'Actions for ' + name}
        className="q-menu contact-actions-menu"
        style={position}
        onToggle={(event) => setExpanded(event.currentTarget.matches(':popover-open'))}
        onKeyDown={(event) => {
          const buttons = [...event.currentTarget.querySelectorAll('button')];
          const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            buttons[
              (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length
            ]?.focus();
          }
        }}
      >
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            closeMenu();
            onEdit();
          }}
        >
          Edit contact
        </button>
        <button
          type="button"
          role="menuitem"
          className="contact-remove-action"
          onClick={() => {
            closeMenu();
            onRemove();
          }}
        >
          Remove contact
        </button>
      </div>
    </>
  );
}

export function CustomerContactsTable({
  contacts,
  onPrimary,
  onEdit,
  onRemove,
  onAdd,
}: {
  contacts: CustomerContact[];
  onPrimary?: (id: string) => void;
  onEdit?: (id: string) => void;
  onRemove?: (id: string) => void;
  onAdd?: () => void;
}) {
  const editable = Boolean(onPrimary && onEdit && onRemove);

  return (
    <div className={'contact-table-scroll' + (editable ? ' contact-table-editable' : '')}>
      <table className="contact-table" aria-label="Customer contacts">
        <thead>
          <tr>
            {contactFields.map((field) => (
              <th key={field.key} scope="col">
                {field.label}
              </th>
            ))}
            {editable && (
              <th scope="col" className="contact-actions-heading">
                Actions
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {!contacts.length && (
            <tr>
              <td colSpan={editable ? 5 : 4} className="q-muted">
                No contacts yet.
              </td>
            </tr>
          )}
          {contacts.map((contact, index) => (
            <tr key={contact.id}>
              <td className="contact-name-cell">
                {index === 0 ? (
                  <span
                    className="contact-primary-star"
                    role="img"
                    aria-label="Primary contact"
                    title="Primary contact"
                  >
                    <StarIcon filled />
                  </span>
                ) : editable ? (
                  <button
                    className="contact-primary-star contact-star-trigger"
                    type="button"
                    aria-label={'Set ' + contact.name + ' as primary contact'}
                    title="Set as primary contact"
                    onClick={() => onPrimary?.(contact.id)}
                  >
                    <StarIcon />
                  </button>
                ) : null}
                <span className="contact-cell-text" title={contact.name}>
                  {contact.name || '—'}
                </span>
              </td>
              {(['email', 'contactNo', 'remark'] as const).map((field) => (
                <td key={field}>
                  {field === 'remark' && contact.remark ? (
                    <ContactRemark remark={contact.remark} />
                  ) : (
                    <span className="contact-cell-text" title={contact[field]}>
                      {contact[field] || '—'}
                    </span>
                  )}
                </td>
              ))}
              {editable && (
                <td className="contact-actions-cell">
                  <ContactActions
                    name={contact.name}
                    onEdit={() => onEdit?.(contact.id)}
                    onRemove={() => onRemove?.(contact.id)}
                  />
                </td>
              )}
            </tr>
          ))}
        </tbody>
        {onAdd && (
          <tfoot>
            <tr>
              <td colSpan={editable ? 5 : 4}>
                <button className="contact-add" type="button" onClick={onAdd}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                  Add contact
                </button>
              </td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

export function CustomerContacts({
  contacts = [],
  onChange,
  showHeading = true,
}: {
  contacts?: CustomerContact[];
  onChange: (contacts: CustomerContact[]) => boolean | void;
  showHeading?: boolean;
}) {
  const [editor, setEditor] = useState<{ id?: string; values: ContactValues } | null>(null);
  const [pending, setPending] = useState<{ type: 'primary' | 'remove'; id: string } | null>(null);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<{ text: string; tone: 'success' | 'danger' } | null>(null);
  const selected = contacts.find((contact) => contact.id === pending?.id);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function editContact(id?: string) {
    const contact = contacts.find((item) => item.id === id);
    setEditor({
      id,
      values: contact
        ? {
            name: contact.name,
            email: contact.email,
            contactNo: contact.contactNo,
            remark: contact.remark,
          }
        : { ...emptyContact },
    });
    setError('');
  }

  function saveContact() {
    if (!editor) return;
    if (!editor.values.name.trim()) {
      setError('Name is required.');
      return;
    }
    const values = {
      name: editor.values.name.trim(),
      email: editor.values.email.trim(),
      contactNo: editor.values.contactNo.trim(),
      remark: editor.values.remark.trim(),
    };
    const saved = onChange(
      editor.id
        ? contacts.map((contact) =>
            contact.id === editor.id ? { ...contact, ...values } : contact,
          )
        : [...contacts, { id: ulid(), ...values }],
    );
    if (saved === false) return;
    setEditor(null);
    setToast({ text: editor.id ? 'Contact updated.' : 'Contact added.', tone: 'success' });
  }

  function confirmPrimary() {
    if (!selected) return;
    if (onChange(makePrimaryContact(contacts, selected.id)) === false) return;
    setPending(null);
    setToast({ text: selected.name + ' is now the primary contact.', tone: 'success' });
  }

  function confirmRemove() {
    if (!selected) return;
    const remaining = removeCustomerContact(contacts, selected.id);
    const removedPrimary = contacts[0]?.id === selected.id;
    if (onChange(remaining) === false) return;
    setPending(null);
    setToast({
      text:
        removedPrimary && remaining[0]
          ? 'Contact removed. ' + remaining[0].name + ' is now the primary contact.'
          : 'Contact removed.',
      tone: 'danger',
    });
  }

  return (
    <section className="customer-contacts" aria-label="Customer contacts">
      {showHeading && (
        <div className="contact-heading">
          <h3>Contacts</h3>
          <ContactCount count={contacts.length} />
        </div>
      )}
      <CustomerContactsTable
        contacts={contacts}
        onAdd={() => editContact()}
        onPrimary={(id) => setPending({ type: 'primary', id })}
        onEdit={(id) => editContact(id)}
        onRemove={(id) => setPending({ type: 'remove', id })}
      />
      <Dialog
        open={editor !== null}
        onOpenChange={(open) => {
          if (!open) setEditor(null);
        }}
        title={editor?.id ? 'Edit contact' : 'Add contact'}
        variant="form"
        footer={
          <>
            <button className="q-button" type="button" onClick={() => setEditor(null)}>
              Cancel
            </button>
            <button className="q-button q-primary" type="button" onClick={saveContact}>
              {editor?.id ? 'Save contact' : 'Add contact'}
            </button>
          </>
        }
      >
        {editor && (
          <div
            className="contact-editor-fields"
            onKeyDown={(event) => {
              if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
                event.preventDefault();
                event.stopPropagation();
                saveContact();
              }
            }}
          >
            {contactFields.map((field) => (
              <label className="q-field" key={field.key}>
                <span>
                  {field.label}
                  {field.key === 'name' ? ' *' : ''}
                </span>
                <input
                  value={editor.values[field.key]}
                  inputMode={
                    field.key === 'email' ? 'email' : field.key === 'contactNo' ? 'tel' : 'text'
                  }
                  onChange={(event) => {
                    const value = event.target.value;
                    setEditor((previous) =>
                      previous
                        ? { ...previous, values: { ...previous.values, [field.key]: value } }
                        : previous,
                    );
                    setError('');
                  }}
                />
              </label>
            ))}
            {error && (
              <span className="q-error" role="alert">
                {error}
              </span>
            )}
          </div>
        )}
      </Dialog>
      <Dialog
        open={pending?.type === 'primary'}
        onOpenChange={(open) => {
          if (!open) setPending(null);
        }}
        title="Change primary contact?"
        description={
          selected
            ? `Make ${selected.name} the primary contact? ${contacts[0]?.name} will become a regular contact.`
            : ''
        }
        footer={
          <>
            <button className="q-button" type="button" onClick={() => setPending(null)}>
              Cancel
            </button>
            <button className="q-button q-primary" type="button" onClick={confirmPrimary}>
              Change primary
            </button>
          </>
        }
      />
      <ConfirmationDialog
        open={pending?.type === 'remove'}
        onOpenChange={(open) => {
          if (!open) setPending(null);
        }}
        title="Remove contact?"
        description={
          selected
            ? `Remove ${selected.name}?${contacts[0]?.id === selected.id && contacts[1] ? ` ${contacts[1].name} will become the primary contact.` : ''}`
            : ''
        }
        confirmLabel="Remove contact"
        onConfirm={confirmRemove}
      />
      {toast && (
        <div
          className={
            'save-toast contact-toast' + (toast.tone === 'danger' ? ' contact-toast-danger' : '')
          }
          role="status"
        >
          <span>{toast.text}</span>
          <button type="button" aria-label="Dismiss notification" onClick={() => setToast(null)}>
            ×
          </button>
        </div>
      )}
    </section>
  );
}
