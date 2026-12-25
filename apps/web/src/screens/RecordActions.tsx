import { useEffect, useId, useRef, useState } from 'react';
import { canCreateInvoice, type InsuranceRecord } from '../data/model';
import { RecordLink } from './RecordLink';
import './RecordActions.css';

export function RecordActions({
  record,
  records = [],
  onView,
  onCreateInvoice,
}: {
  record: InsuranceRecord;
  records?: InsuranceRecord[];
  onView: (record: InsuranceRecord) => void;
  onCreateInvoice?: (record: InsuranceRecord) => void;
}) {
  const showCreateInvoice = Boolean(onCreateInvoice) && canCreateInvoice(record, records);
  const menuId = useId();
  const menu = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!message) return;
    const timeout = window.setTimeout(() => setMessage(''), 3000);
    return () => window.clearTimeout(timeout);
  }, [message]);

  function positionMenu(button: HTMLButtonElement) {
    setMessage('');
    const rect = button.getBoundingClientRect();
    const width = 180;
    const height = showCreateInvoice ? 132 : 94;
    setPosition({
      left: Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8)),
      top:
        rect.bottom + height + 8 <= window.innerHeight
          ? rect.bottom + 4
          : Math.max(8, rect.top - height - 4),
    });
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
        className="q-button record-actions-trigger"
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
