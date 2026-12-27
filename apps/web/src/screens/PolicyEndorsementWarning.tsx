import { useEffect, useId, useLayoutEffect, useRef, useState, type FocusEvent } from 'react';
import { createPortal } from 'react-dom';
import { fieldsByKind } from '../data/fields';
import { endorsablePolicyFields, formatDate, type InsuranceRecord } from '../data/model';
import './PolicyEndorsementWarning.css';

export function PolicyEndorsementWarning({
  label,
  endorsements,
  records,
}: {
  label: string;
  endorsements?: InsuranceRecord[];
  records: InsuranceRecord[];
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pinned = useRef(false);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });

  function show() {
    clearTimeout(timer.current);
    setOpen(true);
  }

  function close() {
    clearTimeout(timer.current);
    pinned.current = false;
    setOpen(false);
  }

  function scheduleClose() {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (pinned.current || trigger.current === document.activeElement) return;
      if (panel.current?.contains(document.activeElement)) return;
      if (trigger.current?.matches(':hover') || panel.current?.matches(':hover')) return;
      close();
    }, 180);
  }

  function handleBlur(event: FocusEvent<HTMLElement>) {
    const next = event.relatedTarget as Node | null;
    if (next && (trigger.current?.contains(next) || panel.current?.contains(next))) return;
    if (pinned.current) close();
    else scheduleClose();
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  useLayoutEffect(() => {
    if (!open) return;
    function positionPanel() {
      const anchor = trigger.current?.getBoundingClientRect();
      const bounds = panel.current?.getBoundingClientRect();
      if (!anchor || !bounds) return;
      const margin = 8;
      const left = Math.max(
        margin,
        Math.min(anchor.left, window.innerWidth - bounds.width - margin),
      );
      const below = anchor.bottom + 4;
      const top =
        below + bounds.height <= window.innerHeight - margin
          ? below
          : Math.max(margin, anchor.top - bounds.height - 4);
      setPosition((previous) =>
        previous.top === top && previous.left === left ? previous : { top, left },
      );
    }
    positionPanel();
    window.addEventListener('resize', positionPanel);
    window.addEventListener('scroll', positionPanel, true);
    return () => {
      window.removeEventListener('resize', positionPanel);
      window.removeEventListener('scroll', positionPanel, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      const target = event.target as Node;
      if (!trigger.current?.contains(target) && !panel.current?.contains(target)) close();
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      const focusInPanel = panel.current?.contains(document.activeElement);
      if (focusInPanel) trigger.current?.focus();
      close();
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  if (!endorsements?.length) return null;
  return (
    <>
      <button
        ref={trigger}
        className="policy-endorsement-warning"
        type="button"
        aria-label={`Upcoming endorsements for ${label}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') show();
        }}
        onPointerLeave={scheduleClose}
        onFocus={show}
        onBlur={handleBlur}
        onClick={() => {
          if (pinned.current) close();
          else {
            pinned.current = true;
            show();
          }
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M10.3 3.8 2.5 18a2 2 0 0 0 1.8 3h15.4a2 2 0 0 0 1.8-3L13.7 3.8a2 2 0 0 0-3.4 0Z" />
          <path d="M12 9v4m0 4h.01" />
        </svg>
      </button>
      {open &&
        createPortal(
          <div
            ref={panel}
            id={id}
            role="dialog"
            aria-label={`Upcoming endorsements for ${label}`}
            tabIndex={0}
            className="policy-endorsement-popover"
            style={position}
            onPointerEnter={() => clearTimeout(timer.current)}
            onPointerLeave={scheduleClose}
            onBlur={handleBlur}
          >
            <strong>Upcoming endorsements</strong>
            {endorsements.map((endorsement) => (
              <PolicyEndorsementEntry
                key={endorsement.id}
                endorsement={endorsement}
                records={records}
              />
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}

export function PolicyEndorsementEntry({
  endorsement,
  records = [],
}: {
  endorsement: InsuranceRecord;
  records?: InsuranceRecord[];
}) {
  const changedFields = endorsablePolicyFields
    .filter((key) => endorsement.change?.[key])
    .map((key) => ({
      key,
      field: fieldsByKind.policies.find((field) => field.key === key)!,
      change: endorsement.change![key]!,
    }));
  return (
    <div className="policy-endorsement-entry">
      <strong>{endorsement.reference}</strong>
      <dl>
        {changedFields.map(({ key, field, change }) => {
          function display(value: string | null) {
            if (!value) return null;
            if (field.relationship)
              return records.find((record) => record.id === value)?.name ?? value;
            return field.input === 'date' ? formatDate(value) : value;
          }
          return (
            <div className="policy-endorsement-change" key={key}>
              <dt>{field.label}</dt>
              <dd>
                <div className="policy-endorsement-comparison">
                  <del>{display(change.old) || '—'}</del>
                  <span aria-label="changes to">→</span>
                  <ins>{display(change.new) || '—'}</ins>
                </div>
              </dd>
            </div>
          );
        })}
        <div>
          <dt>Effective date</dt>
          <dd>{formatDate(endorsement.effectiveDate)}</dd>
        </div>
        <div>
          <dt>Created date</dt>
          <dd>{formatDate(endorsement.createdDate)}</dd>
        </div>
      </dl>
    </div>
  );
}
