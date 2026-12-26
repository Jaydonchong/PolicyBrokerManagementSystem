import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type ReactNode,
} from 'react';
import './styles.scss';

export const chipColors = [
  'neutral',
  'blue',
  'green',
  'amber',
  'red',
  'purple',
  'yellow',
  'orange',
  'teal',
  'pink',
  'focus-blue',
  'gray',
  'ink',
] as const;
export type ChipColor = (typeof chipColors)[number];
export type ChipVariant = 'soft' | 'outline' | 'solid';

const standardColors: ChipColor[] = [
  'neutral',
  'blue',
  'green',
  'amber',
  'red',
  'focus-blue',
  'gray',
  'ink',
];
const companyColors: ChipColor[] = [
  'purple',
  'blue',
  'green',
  'yellow',
  'red',
  'orange',
  'teal',
  'pink',
];

export function isChipColor(value: unknown): value is ChipColor {
  return typeof value === 'string' && chipColors.some((color) => color === value);
}

export function ChipColorSelect({
  label = 'Chip color',
  value,
  onChange,
  variant = 'soft',
}: {
  label?: string;
  value: ChipColor;
  onChange: (color: ChipColor) => void;
  variant?: ChipVariant;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState(value);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const colors = variant === 'solid' ? companyColors : standardColors;

  const close = useCallback((restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) trigger.current?.focus();
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    const element = panel.current;
    if (!element) return;
    const hasPopover = typeof element.showPopover === 'function';
    if (hasPopover) element.showPopover();
    function placePanel() {
      const anchor = trigger.current?.getBoundingClientRect();
      const bounds = panel.current?.getBoundingClientRect();
      if (!anchor || !bounds) return;
      const margin = 8;
      const left = Math.max(
        margin,
        Math.min(anchor.left, window.innerWidth - bounds.width - margin),
      );
      const below = anchor.bottom + margin;
      const top =
        below + bounds.height <= window.innerHeight - margin
          ? below
          : Math.max(margin, anchor.top - bounds.height - margin);
      setPosition((previous) =>
        previous.top === top && previous.left === left ? previous : { top, left },
      );
    }
    placePanel();
    const selected =
      element.querySelector<HTMLButtonElement>('[aria-checked="true"]') ??
      element.querySelector<HTMLButtonElement>('[role="radio"]');
    selected?.focus({ preventScroll: true });
    window.addEventListener('resize', placePanel);
    window.addEventListener('scroll', placePanel, true);
    return () => {
      window.removeEventListener('resize', placePanel);
      window.removeEventListener('scroll', placePanel, true);
      if (hasPopover && element.isConnected) element.hidePopover();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (!trigger.current?.contains(target) && !panel.current?.contains(target)) close(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      close(true);
    }
    document.addEventListener('pointerdown', handlePointerDown, true);
    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open, close]);

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={`q-color-trigger q-value-chip-${value} q-color-${variant}`}
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => {
          if (open) close(false);
          else {
            setPreview(value);
            setOpen(true);
          }
        }}
      >
        <span className="q-color-square" aria-hidden="true" />
      </button>
      {open && (
        <div
          ref={panel}
          id={id}
          role="dialog"
          aria-label={label}
          popover="manual"
          className="q-color-popover"
          style={position}
          onBlur={(event) => {
            const next = event.relatedTarget as Node | null;
            if (next && !panel.current?.contains(next) && !trigger.current?.contains(next))
              close(false);
          }}
        >
          <div className="q-color-grid" role="radiogroup" aria-label="Color presets">
            {colors.map((color, index) => (
              <button
                key={color}
                type="button"
                role="radio"
                aria-label={color}
                aria-checked={value === color}
                tabIndex={value === color || (!colors.includes(value) && index === 0) ? 0 : -1}
                className={`q-color-preset q-value-chip-${color} q-color-${variant}`}
                onPointerEnter={() => setPreview(color)}
                onPointerLeave={() => {
                  const focused = panel.current?.querySelector<HTMLElement>('[role="radio"]:focus');
                  const focusedColor = focused?.dataset.color;
                  setPreview(isChipColor(focusedColor) ? focusedColor : value);
                }}
                data-color={color}
                onFocus={() => setPreview(color)}
                onKeyDown={(event) => {
                  const offsets: Record<string, number> = {
                    ArrowRight: 1,
                    ArrowLeft: -1,
                    ArrowDown: 4,
                    ArrowUp: -4,
                  };
                  const offset = offsets[event.key];
                  if (offset === undefined) return;
                  event.preventDefault();
                  const buttons =
                    panel.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
                  buttons?.[(index + offset + colors.length) % colors.length]?.focus();
                }}
                onClick={() => {
                  if (color !== value) onChange(color);
                  close(true);
                }}
              >
                <span className="q-color-square" aria-hidden="true" />
              </button>
            ))}
          </div>
          <div className="q-color-preview">
            <ValueChip label="Sample" color={preview} variant={variant} />
          </div>
        </div>
      )}
    </>
  );
}

export interface ValueChipProps {
  label: string;
  color?: ChipColor;
  variant?: ChipVariant;
  detailsTitle?: string;
  details?: { label: string; value: string }[];
  popoverContent?: ReactNode;
  onView?: () => void;
}

export function ValueChip({
  label,
  color = 'neutral',
  variant = 'soft',
  detailsTitle = label,
  details,
  popoverContent,
  onView,
}: ValueChipProps) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const popover = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pinned = useRef(false);
  const suppressFocus = useRef(false);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const className = `q-value-chip q-value-chip-${variant} q-value-chip-${color}`;

  function cancelClose() {
    clearTimeout(timer.current);
  }

  const close = useCallback(() => {
    clearTimeout(timer.current);
    pinned.current = false;
    setOpen(false);
  }, []);

  function show() {
    document.dispatchEvent(new CustomEvent('q-value-chip-open', { detail: id }));
    setOpen(true);
  }

  function handleBlur(event: FocusEvent<HTMLElement>) {
    const next = event.relatedTarget as Node | null;
    if (next && (trigger.current?.contains(next) || popover.current?.contains(next))) return;
    if (pinned.current) close();
    else scheduleClose();
  }

  function scheduleClose() {
    cancelClose();
    timer.current = setTimeout(() => {
      const hasFocus =
        trigger.current === document.activeElement ||
        popover.current?.contains(document.activeElement);
      const hasHover = trigger.current?.matches(':hover') || popover.current?.matches(':hover');
      if (!pinned.current && !hasFocus && !hasHover) close();
    }, 200);
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  useLayoutEffect(() => {
    if (!open) return;
    const panel = popover.current;
    const hasPopover = typeof panel?.showPopover === 'function';
    if (hasPopover) panel.showPopover();
    function placePopover() {
      const anchor = trigger.current?.getBoundingClientRect();
      const panel = popover.current?.getBoundingClientRect();
      if (!anchor || !panel) return;
      const margin = 8;
      const left = Math.max(
        margin,
        Math.min(anchor.left, window.innerWidth - panel.width - margin),
      );
      const below = anchor.bottom + margin;
      const above = anchor.top - panel.height - margin;
      const top =
        below + panel.height <= window.innerHeight - margin ? below : Math.max(margin, above);
      setPosition((previous) =>
        previous.top === top && previous.left === left ? previous : { top, left },
      );
    }
    placePopover();
    window.addEventListener('resize', placePopover);
    window.addEventListener('scroll', placePopover, true);
    return () => {
      window.removeEventListener('resize', placePopover);
      window.removeEventListener('scroll', placePopover, true);
      if (hasPopover && panel.isConnected) panel.hidePopover();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (!trigger.current?.contains(target) && !popover.current?.contains(target)) close();
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      const focusInPopover = popover.current?.contains(document.activeElement);
      close();
      if (focusInPopover) {
        suppressFocus.current = true;
        trigger.current?.focus();
        suppressFocus.current = false;
      }
    }
    function handleOtherChip(event: Event) {
      if ((event as CustomEvent<string>).detail !== id) close();
    }
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('q-value-chip-open', handleOtherChip);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('q-value-chip-open', handleOtherChip);
    };
  }, [open, id, close]);

  const content = (
    <>
      {variant !== 'soft' && <span className="q-value-chip-dot" aria-hidden="true" />}
      <span className="q-value-chip-label">{label}</span>
    </>
  );
  if (!details && !onView && !popoverContent) return <span className={className}>{content}</span>;

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={className}
        aria-haspopup={popoverContent ? undefined : 'dialog'}
        aria-expanded={open}
        aria-describedby={open && popoverContent ? id : undefined}
        aria-controls={open ? id : undefined}
        onPointerEnter={(event) => {
          if (event.pointerType !== 'mouse') return;
          cancelClose();
          show();
        }}
        onPointerLeave={scheduleClose}
        onFocus={() => {
          cancelClose();
          if (!suppressFocus.current) show();
        }}
        onBlur={handleBlur}
        onClick={() => {
          cancelClose();
          if (pinned.current) close();
          else {
            pinned.current = true;
            show();
          }
        }}
      >
        {content}
      </button>
      {open && (
        <div
          ref={popover}
          id={id}
          role={popoverContent ? 'tooltip' : 'dialog'}
          popover="manual"
          aria-label={popoverContent ? undefined : detailsTitle + ' details'}
          className="q-value-popover"
          style={position}
          onPointerEnter={cancelClose}
          onPointerLeave={scheduleClose}
          onBlur={handleBlur}
        >
          {popoverContent ?? <strong>{detailsTitle}</strong>}
          {!popoverContent && !!details?.length && (
            <dl>
              {details
                .filter((detail) => detail.value)
                .map((detail) => (
                  <div key={detail.label}>
                    <dt>{detail.label}</dt>
                    <dd>{detail.value}</dd>
                  </div>
                ))}
            </dl>
          )}
          {onView && (
            <button
              className="q-link-button"
              type="button"
              onClick={() => {
                close();
                onView();
              }}
            >
              View record
            </button>
          )}
        </div>
      )}
    </>
  );
}
