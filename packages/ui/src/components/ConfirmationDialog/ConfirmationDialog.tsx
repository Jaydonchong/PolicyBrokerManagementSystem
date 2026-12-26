import { useEffect, useRef, type ReactNode } from 'react';
import { Dialog } from '../Dialog/Dialog';
import './styles.scss';

export interface ConfirmationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
}

export function ConfirmationDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
}: ConfirmationDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) cancelRef.current?.focus();
  }, [open]);

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      className="q-confirmation"
      footer={
        <>
          <button
            ref={cancelRef}
            className="q-button"
            type="button"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </button>
          <button className="q-button q-confirmation-danger" type="button" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </>
      }
    />
  );
}
