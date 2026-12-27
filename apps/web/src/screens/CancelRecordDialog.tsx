import { DatePicker, Dialog } from '@qbe/ui';
import { useId, useState } from 'react';
import { useCurrentUser } from '../data/CurrentUserContext';
import { canCancelRecord, DEMO_DATE, todayDate, type InsuranceRecord } from '../data/model';
import './SecureQuoteDialog.css';

export function CancelRecordDialog({
  record,
  onCancel,
  onClose,
}: {
  record: InsuranceRecord;
  onCancel: (record: InsuranceRecord) => boolean;
  onClose: () => void;
}) {
  const currentUser = useCurrentUser();
  const formId = useId();
  const noun =
    record.kind === 'quotes'
      ? 'quote'
      : record.kind === 'policies'
        ? 'policy'
        : record.kind === 'endorsements'
          ? 'endorsement'
          : 'invoice';
  const [date, setDate] = useState<string | null>(
    record.cancellationDate || (noun === 'quote' ? todayDate() : DEMO_DATE),
  );
  const [error, setError] = useState('');
  const [remarks, setRemarks] = useState('');

  function cancelRecord() {
    if (!canCancelRecord(record)) {
      setError(`This ${noun} cannot be cancelled.`);
      return;
    }
    if (!date) {
      setError('Select a cancellation date.');
      return;
    }
    if (
      !onCancel({
        ...record,
        cancellationDate: date,
        cancelledBy: currentUser.id,
        cancellationRemarks: remarks.trim() || undefined,
      })
    ) {
      setError(`The ${noun} could not be saved in browser storage.`);
      return;
    }
    onClose();
  }

  return (
    <Dialog
      open
      className="cancel-record-dialog"
      title={`Cancel ${noun}`}
      description={`${record.name} · ${record.reference}`}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      footer={
        <>
          <button className="q-button" type="button" onClick={onClose}>
            Close
          </button>
          <button className="q-button q-primary" type="submit" form={formId}>
            Cancel {noun}
          </button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={(event) => {
          event.preventDefault();
          cancelRecord();
        }}
      >
        <DatePicker label="Cancellation date *" value={date} onChange={setDate} />
        <label className="q-field">
          Remarks
          <textarea value={remarks} onChange={(event) => setRemarks(event.target.value)} />
        </label>
        {error && (
          <div className="q-error" role="alert">
            {error}
          </div>
        )}
      </form>
    </Dialog>
  );
}
