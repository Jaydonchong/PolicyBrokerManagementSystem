import { useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { columnPopoverPosition } from './columnPopoverPosition';

interface ColumnPopoverProps {
  trigger: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  children: ReactNode;
  footer: ReactNode;
}

export function ColumnPopover({ trigger, onClose, children, footer }: ColumnPopoverProps) {
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useLayoutEffect(() => {
    close.current = onClose;
  }, [onClose]);

  useLayoutEffect(() => {
    const element = panel.current;
    const button = trigger.current;
    if (!element || !button) return;
    let restoreFocus = true;

    function position() {
      if (!element || !button) return;
      element.style.maxHeight = '';
      const bounds = element.getBoundingClientRect();
      const placement = columnPopoverPosition(button.getBoundingClientRect(), bounds, {
        width: document.documentElement.clientWidth || window.innerWidth,
        height: document.documentElement.clientHeight || window.innerHeight,
      });
      Object.assign(element.style, {
        left: placement.left + 'px',
        top: placement.top + 'px',
        maxHeight: placement.maxHeight + 'px',
      });
    }

    function dismissOutside(event: Event) {
      const target = event.target;
      if (!(target instanceof Node) || element?.contains(target) || button?.contains(target))
        return;
      restoreFocus = false;
      close.current();
    }

    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      close.current();
    }

    position();
    element.focus({ preventScroll: true });
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(position);
    observer?.observe(element);
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    document.addEventListener('pointerdown', dismissOutside, true);
    document.addEventListener('focusin', dismissOutside);
    document.addEventListener('keydown', dismissOnEscape);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', position, true);
      document.removeEventListener('pointerdown', dismissOutside, true);
      document.removeEventListener('focusin', dismissOutside);
      document.removeEventListener('keydown', dismissOnEscape);
      if (restoreFocus && element.contains(document.activeElement))
        button.focus({ preventScroll: true });
    };
  }, [trigger]);

  return createPortal(
    <div ref={panel} className="q-column-popover" role="dialog" aria-label="Columns" tabIndex={-1}>
      <header className="q-column-popover-header">Columns</header>
      {children}
      <footer className="q-column-popover-footer">{footer}</footer>
    </div>,
    document.body,
  );
}
