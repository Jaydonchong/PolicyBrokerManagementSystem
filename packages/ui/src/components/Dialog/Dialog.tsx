import { useEffect, useId, useRef, type ReactNode } from 'react';
import './styles.scss';

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  className?: string;
}

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  className,
}: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;

    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className={className ? `q-dialog ${className}` : 'q-dialog'}
      aria-labelledby={titleId}
      aria-describedby={description != null ? descriptionId : undefined}
      onCancel={(event) => {
        event.preventDefault();
        onOpenChange(false);
      }}
      onClose={(event) => {
        if (open && !event.currentTarget.open) onOpenChange(false);
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        const isOutside =
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom;
        if (isOutside) onOpenChange(false);
      }}
    >
      <header className="q-dialog-header">
        <div className="q-dialog-heading">
          <h2 id={titleId}>{title}</h2>
          {description != null && <div id={descriptionId}>{description}</div>}
        </div>
        <button
          className="q-dialog-close"
          type="button"
          aria-label="Close dialog"
          onClick={() => onOpenChange(false)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </header>
      {children != null && <div className="q-dialog-body">{children}</div>}
      {footer != null && <footer className="q-dialog-footer">{footer}</footer>}
    </dialog>
  );
}
