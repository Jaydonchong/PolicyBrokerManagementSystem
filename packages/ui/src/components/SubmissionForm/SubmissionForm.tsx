import type { ReactNode } from 'react';
import './styles.scss';

export interface SubmissionFormProps<T> {
  title: string;
  values: T;
  errors: Partial<Record<keyof T, string>>;
  onChange: (values: T) => void;
  onSubmit: (values: T) => void;
  onCancel: () => void;
  children: ReactNode;
}

export function SubmissionForm<T>({
  title,
  values,
  errors,
  onSubmit,
  onCancel,
  children,
}: SubmissionFormProps<T>) {
  const hasErrors = Object.values(errors).some(Boolean);
  return (
    <form
      className="q-surface q-form"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(values);
      }}
    >
      <h2>{title}</h2>
      {children}
      {hasErrors && (
        <div className="q-error" role="alert">
          Check the highlighted fields before saving.
        </div>
      )}
      <div className="q-form-actions">
        <button className="q-button" type="button" onClick={onCancel}>
          Cancel
        </button>
        <button className="q-button q-primary" type="submit">
          Save
        </button>
      </div>
    </form>
  );
}
