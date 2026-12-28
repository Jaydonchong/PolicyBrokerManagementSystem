import { useEffect, useId, useRef, useState } from 'react';
import { Dialog, useDialogDismiss } from '@qbe/ui';
import { useMediaQuery } from '../useMediaQuery';
import { pathForRecord } from '../navigation';
import {
  canCreateInvoice,
  DELETED_STATUS,
  recordStatus,
  type InsuranceRecord,
} from '../data/model';
import { RecordLink } from './RecordLink';
import './RecordActions.css';

function menuPosition(
  rect: Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>,
  extraActions: number,
  atPointer = false,
) {
  const width = 180;
  const height = 94 + extraActions * 38;
  const opensBelow = rect.bottom + height + 8 <= window.innerHeight;
  return {
    left: Math.max(
      8,
      Math.min(atPointer ? rect.left : rect.right - width, window.innerWidth - width - 8),
    ),
    top: opensBelow ? rect.bottom + 4 : Math.max(8, rect.top - height - 4),
    transformOrigin: `${opensBelow ? 'top' : 'bottom'} ${atPointer ? 'left' : 'right'}`,
  };
}

export function RecordActions({
  record,
  records = [],
  onView,
  onCreateInvoice,
  onCreatePayment,
  onSecure,
  contextMenuOnly = false,
}: {
  record: InsuranceRecord;
  records?: InsuranceRecord[];
  onView: (record: InsuranceRecord) => void;
  onCreateInvoice?: (record: InsuranceRecord) => void;
  onCreatePayment?: (record: InsuranceRecord) => void;
  onSecure?: (record: InsuranceRecord) => void;
  contextMenuOnly?: boolean;
}) {
  const isDeleted = recordStatus(record, records) === DELETED_STATUS;
  const showCreateInvoice =
    !isDeleted && Boolean(onCreateInvoice) && canCreateInvoice(record, records);
  const showCreatePayment = !isDeleted && record.kind === 'invoices' && Boolean(onCreatePayment);
  const showSecure = !isDeleted && record.kind === 'quotes' && Boolean(onSecure);
  const extraActions = Number(showCreateInvoice) + Number(showCreatePayment) + Number(showSecure);
  const mobile = useMediaQuery('(max-width: 560px)');
  const recordPath = pathForRecord(record);
  const menuId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0, transformOrigin: 'top right' });
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!message) return;
    const timeout = window.setTimeout(() => setMessage(''), 3000);
    return () => window.clearTimeout(timeout);
  }, [message]);

  useEffect(() => {
    const button = trigger.current;
    const row = button?.closest('tr');
    if (!button || !row) return;

    function openRowMenu(event: MouseEvent) {
      if (mobile) {
        event.preventDefault();
        setExpanded(true);
        return;
      }
      const actionMenu = menu.current;
      if (!actionMenu || !button) return;
      event.preventDefault();
      setMessage('');
      const rect =
        event.button === 0
          ? button.getBoundingClientRect()
          : {
              left: event.clientX,
              right: event.clientX,
              top: event.clientY,
              bottom: event.clientY,
            };
      setPosition(menuPosition(rect, extraActions, event.button !== 0));
      actionMenu.showPopover();
      actionMenu.querySelector<HTMLElement>('a, button')?.focus({ preventScroll: true });
    }

    function handleRowClick(event: MouseEvent) {
      if (
        !mobile ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const target = event.target;
      if (!(target instanceof Element) || target.closest('dialog')) return;
      const interactive = target.closest('a, button, input, select, textarea, label, [popover]');
      if (interactive && interactive.getAttribute('href') !== recordPath) return;
      event.preventDefault();
      event.stopPropagation();
      setExpanded(true);
    }

    row.addEventListener('contextmenu', openRowMenu);
    row.addEventListener('click', handleRowClick, true);
    return () => {
      row.removeEventListener('contextmenu', openRowMenu);
      row.removeEventListener('click', handleRowClick, true);
    };
  }, [extraActions, mobile, recordPath]);

  useEffect(() => {
    const media = window.matchMedia('(max-width: 560px)');
    function closeOnResize() {
      setExpanded(false);
    }
    media.addEventListener('change', closeOnResize);
    return () => media.removeEventListener('change', closeOnResize);
  }, []);

  function positionMenu(button: HTMLButtonElement) {
    setMessage('');
    setPosition(menuPosition(button.getBoundingClientRect(), extraActions));
  }

  async function copyReference() {
    try {
      await navigator.clipboard.writeText(record.reference);
      setMessage('Reference ID copied.');
    } catch {
      setMessage('Could not copy reference ID.');
    }
  }

  function closeMenu() {
    if (mobile) setExpanded(false);
    else menu.current?.hidePopover();
  }

  const menuItems = (
    <RecordActionItems
      record={record}
      onView={onView}
      onClose={closeMenu}
      onCopy={() => void copyReference()}
      showSecure={showSecure}
      secureDisabled={
        Boolean(record.cancellationDate || record.securedDate) ||
        recordStatus(record, records) === 'Paid'
      }
      onSecure={onSecure}
      showCreateInvoice={showCreateInvoice}
      onCreateInvoice={onCreateInvoice}
      showCreatePayment={showCreatePayment}
      onCreatePayment={onCreatePayment}
    />
  );

  return (
    <>
      <button
        ref={trigger}
        className={
          contextMenuOnly
            ? 'q-button record-actions-trigger record-actions-keyboard-trigger'
            : 'q-button record-actions-trigger'
        }
        type="button"
        aria-label={'Actions for ' + record.reference}
        aria-expanded={expanded}
        aria-controls={mobile ? undefined : menuId}
        aria-haspopup={mobile ? 'dialog' : undefined}
        popoverTarget={mobile ? undefined : menuId}
        onClick={(event) => {
          if (mobile) setExpanded(true);
          else positionMenu(event.currentTarget);
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="5" cy="12" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="19" cy="12" r="2" />
        </svg>
      </button>
      {mobile ? (
        <Dialog
          open={expanded}
          onOpenChange={setExpanded}
          title="Record actions"
          description={record.name + ' · ' + record.reference}
          variant="action"
          className="record-actions-drawer"
        >
          {menuItems}
        </Dialog>
      ) : (
        <div
          ref={menu}
          id={menuId}
          popover="auto"
          className="q-menu record-actions-menu"
          style={position}
          onToggle={(event) => setExpanded(event.currentTarget.matches(':popover-open'))}
        >
          {menuItems}
        </div>
      )}
      <span className={message ? 'record-copy-status' : 'q-sr-only'} role="status">
        {message}
      </span>
    </>
  );
}

function RecordActionItems({
  record,
  onView,
  onClose,
  onCopy,
  showSecure,
  secureDisabled,
  onSecure,
  showCreateInvoice,
  onCreateInvoice,
  showCreatePayment,
  onCreatePayment,
}: {
  record: InsuranceRecord;
  onView: (record: InsuranceRecord) => void;
  onClose: () => void;
  onCopy: () => void;
  showSecure: boolean;
  secureDisabled: boolean;
  onSecure?: (record: InsuranceRecord) => void;
  showCreateInvoice: boolean;
  onCreateInvoice?: (record: InsuranceRecord) => void;
  showCreatePayment: boolean;
  onCreatePayment?: (record: InsuranceRecord) => void;
}) {
  const dismiss = useDialogDismiss();
  function run(action: () => void) {
    dismiss(() => {
      onClose();
      action();
    });
  }
  return (
    <>
      <RecordLink record={record} onView={() => run(() => onView(record))}>
        Open
      </RecordLink>
      {showSecure && (
        <button
          type="button"
          disabled={secureDisabled}
          onClick={() => run(() => onSecure?.(record))}
        >
          Secure
        </button>
      )}
      {showCreateInvoice && (
        <button type="button" onClick={() => run(() => onCreateInvoice?.(record))}>
          Create invoice
        </button>
      )}
      {showCreatePayment && (
        <button type="button" onClick={() => run(() => onCreatePayment?.(record))}>
          Create payment
        </button>
      )}
      <button type="button" onClick={() => run(onCopy)}>
        Copy reference ID
      </button>
    </>
  );
}
