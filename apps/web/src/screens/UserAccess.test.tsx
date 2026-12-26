import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { createSeedData } from '../data/seed';
import { loadPrototypeData } from '../data/storage';
import { RecordForm } from './RecordForm';
import { Records } from './Records';

it('keeps user management without an access role', () => {
  const data = createSeedData();
  const user = data.records.find((record) => record.kind === 'users')!;
  const form = renderToStaticMarkup(
    <RecordForm
      kind="users"
      record={user}
      records={data.records}
      optionValues={data.optionValues}
      onSave={() => {}}
      onCancel={() => {}}
    />,
  );
  const table = renderToStaticMarkup(
    <Records kind="users" records={data.records} onView={() => {}} />,
  );
  expect(form).toContain('Alias');
  expect(form).toContain('Status');
  expect(form).not.toContain('>Access');
  expect(table).not.toContain('>Access</button>');
  for (const record of data.records.filter((record) => record.kind === 'users')) {
    expect(record).not.toHaveProperty('role');
  }
});

it('removes saved access roles while preserving users', () => {
  const data = createSeedData();
  const user = data.records.find((record) => record.kind === 'users')!;
  const legacy = {
    ...data,
    records: data.records.map((record) =>
      record.id === user.id ? { ...record, role: 'Admin' } : record,
    ),
  };
  let stored = JSON.stringify(legacy);
  vi.stubGlobal('localStorage', {
    getItem: () => stored,
    setItem: (_key: string, value: string) => {
      stored = value;
    },
  });
  try {
    const restored = loadPrototypeData().records.find((record) => record.id === user.id);
    expect(restored).toEqual(user);
    expect(
      JSON.parse(stored).records.find((record: { id: string }) => record.id === user.id),
    ).not.toHaveProperty('role');
  } finally {
    vi.unstubAllGlobals();
  }
});
