import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import { RecordForm } from './RecordForm';

describe('record form options', () => {
  it('does not show a follow-up field on quotes', () => {
    const data = createSeedData();
    const markup = renderToStaticMarkup(
      createElement(RecordForm, {
        kind: 'quotes',
        records: data.records,
        optionValues: data.optionValues,
        onSave: () => {},
        onCancel: () => {},
      }),
    );
    expect(markup).not.toContain('Follow-up');
  });

  it('displays an existing insurance class after the option is removed', () => {
    const data = createSeedData();
    const record = data.records.find((item) => item.kind === 'policies')!;
    data.optionValues.insuranceClass = ['Motor'];
    const markup = renderToStaticMarkup(
      createElement(RecordForm, {
        kind: 'policies',
        record: { ...record, insuranceClass: 'Marine' },
        records: data.records,
        optionValues: data.optionValues,
        onSave: () => {},
        onCancel: () => {},
      }),
    );
    expect(markup).toContain('>Marine<');
  });
});

it('renders an embedded record form without a second heading or surface', () => {
  const data = createSeedData();
  const markup = renderToStaticMarkup(
    createElement(RecordForm, {
      kind: 'policies',
      records: data.records,
      optionValues: data.optionValues,
      onSave: () => {},
      onCancel: () => {},
      embedded: true,
    }),
  );

  expect(markup).not.toContain('New policy');
  expect(markup).not.toContain('q-surface');
  expect(markup).toContain('type="submit"');
});
