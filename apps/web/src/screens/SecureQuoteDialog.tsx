import { DatePicker, Dialog, Select } from '@qbe/ui';
import { useId, useState } from 'react';
import { useCurrentUser } from '../data/CurrentUserContext';
import { DEMO_DATE, type InsuranceRecord } from '../data/model';
import { validateQuoteDates } from '../data/validation';
import { relationshipOptions } from './relationshipOptions';
import './SecureQuoteDialog.css';

export function SecureQuoteDialog({
  quote,
  records,
  onSecure,
  onClose,
}: {
  quote: InsuranceRecord;
  records: InsuranceRecord[];
  onSecure: (quote: InsuranceRecord) => boolean;
  onClose: () => void;
}) {
  const currentUser = useCurrentUser();
  const formId = useId();
  const [date, setDate] = useState<string | null>(quote.securedDate || DEMO_DATE);
  const [user, setUser] = useState<string | null>(quote.securedBy || currentUser.id);
  const [error, setError] = useState('');

  function secureQuote() {
    if (quote.cancellationDate) {
      setError('A cancelled quote cannot be secured.');
      return;
    }
    if (!date || !user) {
      setError('Select a secured date and user.');
      return;
    }
    const updated = { ...quote, securedDate: date, securedBy: user };
    const dateError = validateQuoteDates(updated);
    if (dateError) {
      setError(dateError);
      return;
    }
    if (!onSecure(updated)) {
      setError('The quote could not be saved in browser storage.');
      return;
    }
    onClose();
  }

  return (
    <Dialog
      open
      className="secure-quote-dialog"
      title="Secure quote"
      description={`${quote.name} · ${quote.reference}`}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      footer={
        <>
          <button className="q-button" type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="q-button q-primary" type="submit" form={formId}>
            Secure
          </button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={(event) => {
          event.preventDefault();
          secureQuote();
        }}
      >
        <div className="secure-quote-fields">
          <DatePicker label="Secured date *" value={date} onChange={setDate} />
          <Select
            label="Secured by *"
            options={relationshipOptions(records, 'users')}
            value={user}
            onChange={setUser}
            searchable
            linked
            display="user"
          />
        </div>
        {error && (
          <div className="q-error" role="alert">
            {error}
          </div>
        )}
      </form>
    </Dialog>
  );
}
