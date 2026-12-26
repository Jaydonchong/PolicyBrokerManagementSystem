import { SubmissionForm } from '@qbe/ui';
import { useState } from 'react';
import { ulid } from 'ulid';
import { useCurrentUser } from '../data/CurrentUserContext';
import { DEMO_DATE, type Payment } from '../data/model';

type PaymentValues = { reference: string; remarks: string; amount: string; paidBy: string };

export function PaymentForm({
  onSave,
  onCancel,
}: {
  onSave: (payment: Payment) => void;
  onCancel: () => void;
}) {
  const currentUser = useCurrentUser();
  const [values, setValues] = useState<PaymentValues>({
    reference: '',
    remarks: '',
    amount: '',
    paidBy: '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof PaymentValues, string>>>({});

  function changeField(key: keyof PaymentValues, value: string) {
    setValues((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => ({ ...previous, [key]: undefined }));
  }

  function submit(next: PaymentValues) {
    const nextErrors: Partial<Record<keyof PaymentValues, string>> = {};
    if (!next.reference.trim()) nextErrors.reference = 'Reference ID is required.';
    if (!next.paidBy.trim()) nextErrors.paidBy = 'Paid by is required.';
    const amount = Number(next.amount);
    const validAmount =
      /^\d+(\.\d{1,2})?$/.test(next.amount) &&
      Number.isSafeInteger(Math.round(amount * 100)) &&
      amount > 0;
    if (!validAmount) nextErrors.amount = 'Enter a positive amount with up to two decimal places.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    onSave({
      id: ulid(),
      reference: next.reference.trim(),
      remarks: next.remarks.trim(),
      amount,
      paidBy: next.paidBy.trim(),
      createdDate: DEMO_DATE,
      createdBy: currentUser.id,
    });
  }

  return (
    <SubmissionForm
      title="Create payment"
      values={values}
      errors={errors}
      onChange={setValues}
      onSubmit={submit}
      onCancel={onCancel}
      embedded
    >
      <div className="form-grid">
        {(
          [
            ['reference', 'Reference ID'],
            ['amount', 'Amount paid (MYR)'],
            ['paidBy', 'Paid by'],
            ['remarks', 'Remarks'],
          ] as const
        ).map(([key, label]) => (
          <label className="q-field" key={key}>
            <span>{label}</span>
            {key === 'remarks' ? (
              <textarea
                value={values[key]}
                onChange={(event) => changeField(key, event.target.value)}
              />
            ) : (
              <input
                type={key === 'amount' ? 'number' : 'text'}
                step={key === 'amount' ? '0.01' : undefined}
                min={key === 'amount' ? '0.01' : undefined}
                value={values[key]}
                aria-invalid={Boolean(errors[key])}
                onChange={(event) => changeField(key, event.target.value)}
              />
            )}
            {errors[key] && <small className="q-error">{errors[key]}</small>}
          </label>
        ))}
      </div>
    </SubmissionForm>
  );
}
