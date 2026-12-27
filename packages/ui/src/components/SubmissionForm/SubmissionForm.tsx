import type { ReactNode } from 'react';
import { useDialogDismiss } from '../Dialog/Dialog';
import './styles.scss';

export interface SubmissionFormProps<T> {
  title: string;
  values: T;
  errors: Partial<Record<keyof T, string>>;
  onChange: (values: T) => void;
  onSubmit: (values: T) => void;
  onCancel: () => void;
  embedded?: boolean;
  children: ReactNode;
}

export function SubmissionForm<T>({
  title,
  values,
  errors,
  onSubmit,
  onCancel,
  embedded = false,
  children,
}: SubmissionFormProps<T>) {
  const dismissDialog = useDialogDismiss();
  const hasErrors = Object.values(errors).some(Boolean);
  return (
    <form
      className={embedded ? 'q-form q-form-embedded' : 'q-surface q-form'}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(values);
      }}
    >
      {!embedded && <h2>{title}</h2>}
      <div className="q-form-fields">{children}</div>
      {hasErrors && (
        <div className="q-error" role="alert">
          Check the highlighted fields before saving.
        </div>
      )}
      <div className="q-form-actions">
        <button className="q-button" type="button" onClick={() => dismissDialog(onCancel)}>
          Cancel
        </button>
        <button className="q-button q-primary" type="submit">
          Save
        </button>
      </div>
    </form>
  );
}
