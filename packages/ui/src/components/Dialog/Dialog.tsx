import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import './styles.scss';

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  className?: string;
  variant?: 'form' | 'action';
}

type DismissDialog = (afterDismiss: () => void) => void;
const DialogDismissContext = createContext<DismissDialog>((afterDismiss) => afterDismiss());

export function useDialogDismiss() {
  return useContext(DialogDismissContext);
}

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  className,
  variant,
}: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const [closing, setClosing] = useState(false);
  const pendingDismiss = useRef<(() => void) | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  function finishDismiss() {
    const callback = pendingDismiss.current;
    if (!callback) return;
    pendingDismiss.current = null;
    clearTimeout(closeTimer.current);
    dialogRef.current?.close();
    setClosing(false);
    callback();
  }

  function dismiss(callback: () => void) {
    if (pendingDismiss.current) return;
    const afterDismiss =
      variant === 'action'
        ? () => {
            onOpenChange(false);
            callback();
          }
        : callback;
    const phone = window.matchMedia?.('(max-width: 560px)').matches;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!phone || reducedMotion) {
      afterDismiss();
      return;
    }
    pendingDismiss.current = afterDismiss;
    setClosing(true);
    closeTimer.current = setTimeout(finishDismiss, 300);
  }

  useEffect(
    () => () => {
      clearTimeout(closeTimer.current);
      pendingDismiss.current = null;
    },
    [],
  );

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
      className={[
        'q-dialog',
        variant === 'form' && 'q-form-dialog',
        variant === 'action' && 'q-action-drawer',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      data-closing={closing || undefined}
      aria-labelledby={titleId}
      aria-describedby={description != null ? descriptionId : undefined}
      onCancel={(event) => {
        event.preventDefault();
        dismiss(() => onOpenChange(false));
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
        if (isOutside) dismiss(() => onOpenChange(false));
      }}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && event.animationName === 'q-dialog-exit')
          finishDismiss();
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
          onClick={() => dismiss(() => onOpenChange(false))}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </header>
      {children != null && (
        <DialogDismissContext.Provider value={dismiss}>
          <div className="q-dialog-body">{children}</div>
        </DialogDismissContext.Provider>
      )}
      {footer != null && <footer className="q-dialog-footer">{footer}</footer>}
    </dialog>
  );
}
