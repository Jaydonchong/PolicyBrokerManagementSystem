import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { Dialog } from '../Dialog/Dialog';
import { ColumnPopover } from './ColumnPopover';
import type { TableColumnLayout } from './columnLayout';
import './ColumnPicker.scss';

interface PickerColumn {
  key: string;
  label: string;
  hideable?: boolean;
}

interface ColumnPickerProps {
  id: string;
  columns: PickerColumn[];
  visibleKeys: string[];
  defaultOrder: string[];
  defaultVisibleKeys: string[];
  phone: boolean;
  trigger: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  onSave: (layout: TableColumnLayout) => boolean;
}

interface DragState {
  key: string;
  pointerId: number;
  offset: number;
  originalOrder: string[];
  portalTarget: HTMLElement;
  top: number;
  left: number;
  width: number;
  height: number;
  settling?: boolean;
}

function reducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

function pinned(key: string) {
  return key === 'name' || key === 'actions';
}

function moveColumn(order: string[], key: string, target: number): string[] {
  if (pinned(key)) return order;
  const remaining = order.filter((item) => item !== key);
  const first = remaining[0] === 'name' ? 1 : 0;
  const last = remaining.at(-1) === 'actions' ? remaining.length - 1 : remaining.length;
  const position = Math.max(first, Math.min(last, target));
  const next = [...remaining];
  next.splice(position, 0, key);
  return next;
}

export function ColumnPicker({
  id,
  columns,
  visibleKeys,
  defaultOrder,
  defaultVisibleKeys,
  phone,
  trigger,
  onClose,
  onSave,
}: ColumnPickerProps) {
  const [layout, setLayout] = useState<TableColumnLayout>(() => ({
    order: columns.map((column) => column.key),
    visibleKeys: [...visibleKeys],
  }));
  const [drag, setDrag] = useState<DragState | null>(null);
  const [error, setError] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const list = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const previousPositions = useRef<Map<string, number> | null>(null);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const scrollFrame = useRef<number | undefined>(undefined);
  const pointerY = useRef(0);

  useEffect(
    () => () => {
      clearTimeout(settleTimer.current);
      if (scrollFrame.current !== undefined) cancelAnimationFrame(scrollFrame.current);
    },
    [],
  );

  useLayoutEffect(() => {
    const positions = previousPositions.current;
    previousPositions.current = null;
    if (!positions || reducedMotion()) return;
    list.current?.querySelectorAll<HTMLElement>('[data-column-key]').forEach((row) => {
      const oldTop = positions.get(row.dataset.columnKey!);
      if (oldTop === undefined) return;
      const delta = oldTop - row.getBoundingClientRect().top;
      if (delta)
        row.animate?.(
          [{ transform: 'translateY(' + delta + 'px)' }, { transform: 'translateY(0)' }],
          { duration: 180, easing: 'cubic-bezier(.2,.8,.2,1)' },
        );
    });
  }, [layout.order]);

  function rememberPositions() {
    previousPositions.current = new Map(
      [...(list.current?.querySelectorAll<HTMLElement>('[data-column-key]') ?? [])].map((row) => [
        row.dataset.columnKey!,
        row.getBoundingClientRect().top,
      ]),
    );
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>, key: string) {
    if (event.button !== 0 || dragRef.current || !list.current) return;
    const row = event.currentTarget.closest<HTMLElement>('[data-column-key]');
    const portalTarget = row?.closest<HTMLElement>('dialog, .q-column-popover');
    if (!row || !portalTarget) return;
    event.preventDefault();
    const rect = row.getBoundingClientRect();
    const next: DragState = {
      key,
      pointerId: event.pointerId,
      offset: event.clientY - rect.top,
      originalOrder: [...layout.order],
      portalTarget,
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
    };
    dragRef.current = next;
    pointerY.current = event.clientY;
    list.current.setPointerCapture(event.pointerId);
    setDrag(next);
    function scrollWhileDragging() {
      const currentList = list.current;
      if (!dragRef.current || !currentList) return;
      const bounds = currentList.getBoundingClientRect();
      if (pointerY.current < bounds.top + 24) currentList.scrollTop -= 8;
      else if (pointerY.current > bounds.bottom - 24) currentList.scrollTop += 8;
      scrollFrame.current = requestAnimationFrame(scrollWhileDragging);
    }
    scrollFrame.current = requestAnimationFrame(scrollWhileDragging);
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const current = dragRef.current;
    if (!current || current.settling || event.pointerId !== current.pointerId) return;
    pointerY.current = event.clientY;
    const next = { ...current, top: event.clientY - current.offset };
    dragRef.current = next;
    setDrag(next);
    placeDrag(next.top + next.height / 2);
  }

  function placeDrag(center: number) {
    const current = dragRef.current;
    if (!current || current.settling || !list.current) return;
    const rows = [...list.current.querySelectorAll<HTMLElement>('[data-column-key]')];
    const before = rows.find((row) => {
      const rect = row.getBoundingClientRect();
      return center < rect.top + rect.height / 2;
    })?.dataset.columnKey;
    const remaining = layout.order.filter((key) => key !== current.key);
    const target = before ? remaining.indexOf(before) : remaining.length;
    const order = moveColumn(layout.order, current.key, target);
    if (order.every((key, index) => key === layout.order[index])) return;
    rememberPositions();
    setLayout((previous) => ({ ...previous, order }));
  }

  function finishDrag(event: PointerEvent<HTMLDivElement>, cancelled = false) {
    const current = dragRef.current;
    if (!current || current.settling || event.pointerId !== current.pointerId) return;
    if (scrollFrame.current !== undefined) cancelAnimationFrame(scrollFrame.current);
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
    if (cancelled) setLayout((previous) => ({ ...previous, order: current.originalOrder }));
    const placeholder = list.current?.querySelector<HTMLElement>('.q-column-placeholder');
    function finish() {
      dragRef.current = null;
      setDrag(null);
      list.current
        ?.querySelector<HTMLButtonElement>(
          '[data-column-key="' + CSS.escape(current!.key) + '"] .q-column-handle',
        )
        ?.focus({ preventScroll: true });
    }
    if (!placeholder || reducedMotion() || cancelled) {
      finish();
      return;
    }
    const rect = placeholder.getBoundingClientRect();
    const settling = {
      ...current,
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
      settling: true,
    };
    dragRef.current = settling;
    setDrag(settling);
    settleTimer.current = setTimeout(finish, 180);
  }

  function keyboardMove(key: string, direction: number) {
    if (dragRef.current) return;
    const index = layout.order.indexOf(key);
    const order = moveColumn(layout.order, key, index + direction);
    if (order.every((item, position) => item === layout.order[position])) return;
    rememberPositions();
    setLayout({ ...layout, order });
    setAnnouncement((columns.find((column) => column.key === key)?.label ?? key) + ' moved.');
  }

  const byKey = new Map(columns.map((column) => [column.key, column]));
  const ghostColumn = drag ? byKey.get(drag.key) : undefined;
  const footer = (
    <>
      <button
        type="button"
        className="q-button q-column-reset"
        disabled={!!drag}
        onClick={() => {
          const allowed = new Set(columns.map((column) => column.key));
          const order = defaultOrder.filter((key) => allowed.has(key));
          setLayout({ order, visibleKeys: [...defaultVisibleKeys] });
          setError('');
        }}
      >
        Reset to default
      </button>
      <button type="button" className="q-button" disabled={!!drag} onClick={onClose}>
        Cancel
      </button>
      <button
        type="button"
        className="q-button q-primary"
        disabled={!!drag}
        onClick={() => {
          if (!onSave(layout))
            setError('Could not save column preferences. Check browser storage and try again.');
        }}
      >
        Save changes
      </button>
    </>
  );
  const content = (
    <>
      <div
        id={id}
        ref={list}
        className="q-column-list"
        onScroll={() => {
          const current = dragRef.current;
          if (current) placeDrag(current.top + current.height / 2);
        }}
        onPointerMove={moveDrag}
        onPointerUp={(event) => finishDrag(event)}
        onPointerCancel={(event) => finishDrag(event, true)}
        onLostPointerCapture={(event) => finishDrag(event, true)}
      >
        {layout.order.map((key) => {
          const column = byKey.get(key);
          if (!column) return null;
          if (drag?.key === key)
            return (
              <div
                key={key}
                className="q-column-placeholder"
                style={{ height: drag.height }}
                aria-hidden="true"
              />
            );
          return (
            <div key={key} className="q-column-row" data-column-key={key}>
              {pinned(key) ? (
                <span className="q-column-handle-space" />
              ) : (
                <button
                  type="button"
                  className="q-column-handle"
                  aria-label={'Reorder ' + column.label}
                  title="Drag to reorder, or use the arrow keys"
                  onPointerDown={(event) => startDrag(event, key)}
                  onKeyDown={(event) => {
                    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
                    event.preventDefault();
                    keyboardMove(key, event.key === 'ArrowUp' ? -1 : 1);
                  }}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    {[7, 12, 17].flatMap((y) =>
                      [9, 15].map((x) => <circle key={x + '-' + y} cx={x} cy={y} r="1.5" />),
                    )}
                  </svg>
                </button>
              )}
              <label>
                <input
                  type="checkbox"
                  checked={column.hideable === false || layout.visibleKeys.includes(key)}
                  disabled={column.hideable === false || !!drag}
                  onChange={(event) =>
                    setLayout((previous) => ({
                      ...previous,
                      visibleKeys: event.target.checked
                        ? [...previous.visibleKeys, key]
                        : previous.visibleKeys.filter((item) => item !== key),
                    }))
                  }
                />
                <span>{column.label}</span>
              </label>
              {pinned(key) && <small>Pinned</small>}
            </div>
          );
        })}
      </div>
      {drag &&
        ghostColumn &&
        createPortal(
          <div
            className={'q-column-ghost' + (drag.settling ? ' q-column-settling' : '')}
            aria-hidden="true"
            style={{ top: drag.top, left: drag.left, width: drag.width, height: drag.height }}
          >
            <div className="q-column-row">
              <span className="q-column-handle-space">⠿</span>
              <label>
                <input
                  type="checkbox"
                  checked={ghostColumn.hideable === false || layout.visibleKeys.includes(drag.key)}
                  readOnly
                  tabIndex={-1}
                />
                {ghostColumn.label}
              </label>
            </div>
          </div>,
          drag.portalTarget,
        )}
      <span className="q-sr-only" role="status">
        {announcement}
      </span>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
  return phone ? (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Columns"
      variant="action"
      className="q-column-dialog"
      footer={footer}
    >
      {content}
    </Dialog>
  ) : (
    <ColumnPopover trigger={trigger} onClose={onClose} footer={footer}>
      {content}
    </ColumnPopover>
  );
}
