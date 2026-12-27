import { useEffect, useId, useRef, useState } from 'react';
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

    row.addEventListener('contextmenu', openRowMenu);
    return () => row.removeEventListener('contextmenu', openRowMenu);
  }, [extraActions]);

  function positionMenu(button: HTMLButtonElement) {
    setMessage('');
    setPosition(menuPosition(button.getBoundingClientRect(), extraActions));
  }

  async function copyReference() {
    menu.current?.hidePopover();
    try {
      await navigator.clipboard.writeText(record.reference);
      setMessage('Reference ID copied.');
    } catch {
      setMessage('Could not copy reference ID.');
    }
  }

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
        aria-controls={menuId}
        popoverTarget={menuId}
        onClick={(event) => positionMenu(event.currentTarget)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="5" cy="12" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="19" cy="12" r="2" />
        </svg>
      </button>
      <div
        ref={menu}
        id={menuId}
        popover="auto"
        className="q-menu record-actions-menu"
        style={position}
        onToggle={(event) => setExpanded(event.currentTarget.matches(':popover-open'))}
      >
        <RecordLink record={record} onView={onView}>
          Open
        </RecordLink>
        {showSecure && (
          <button
            type="button"
            disabled={
              Boolean(record.cancellationDate || record.securedDate) ||
              recordStatus(record, records) === 'Paid'
            }
            onClick={() => {
              menu.current?.hidePopover();
              onSecure?.(record);
            }}
          >
            Secure
          </button>
        )}
        {showCreateInvoice && (
          <button
            type="button"
            onClick={() => {
              menu.current?.hidePopover();
              onCreateInvoice?.(record);
            }}
          >
            Create invoice
          </button>
        )}
        {showCreatePayment && (
          <button
            type="button"
            onClick={() => {
              menu.current?.hidePopover();
              onCreatePayment?.(record);
            }}
          >
            Create payment
          </button>
        )}
        <button type="button" onClick={() => void copyReference()}>
          Copy reference ID
        </button>
      </div>
      <span className={message ? 'record-copy-status' : 'q-sr-only'} role="status">
        {message}
      </span>
    </>
  );
}
