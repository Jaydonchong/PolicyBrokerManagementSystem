import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { newCustomerValue } from '../data/customerDraft';
import { CustomerField } from './CustomerField';

it('limits the inline customer reference ID input to 12 characters', () => {
  const markup = renderToStaticMarkup(
    <CustomerField
      records={[]}
      state={{
        draft: null,
        editing: true,
        setDraft: () => {},
        setEditing: () => {},
      }}
      onChange={() => {}}
    />,
  );
  expect(markup).toMatch(/<input[^>]*maxLength="12"/i);
});

it('shows Unsaved as the ID of an ad hoc customer', () => {
  const markup = renderToStaticMarkup(
    <CustomerField
      records={[]}
      value={newCustomerValue}
      state={{
        draft: { name: 'Draft customer', reference: 'C1' },
        editing: false,
        setDraft: () => {},
        setEditing: () => {},
      }}
      onChange={() => {}}
    />,
  );
  expect(markup).toContain('<small class="q-resource-id">Unsaved</small>');
  expect(markup).not.toContain('<small class="q-resource-id">New</small>');
});
