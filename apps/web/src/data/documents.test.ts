import { afterEach, expect, it, vi } from 'vitest';
import { unzipSync, strFromU8 } from 'fflate';
import * as documents from './documents';

const { readDocuments } = documents;

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('reads uploaded files with their metadata', async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-26T08:30:00Z'));
  vi.stubGlobal(
    'FileReader',
    class {
      result = 'data:text/plain;base64,SGVsbG8=';
      onload?: () => void;
      readAsDataURL() {
        this.onload?.();
      }
    },
  );
  const [document] = await readDocuments(
    [new File(['Hello'], 'notes.txt', { type: 'text/plain' })],
    'user-1',
    'Schedule',
  );
  expect(document).toMatchObject({
    name: 'notes.txt',
    kind: 'text/plain',
    sizeBytes: 5,
    addedAt: '2026-12-26T08:30:00.000Z',
    createdBy: 'user-1',
    dataUrl: 'data:text/plain;base64,SGVsbG8=',
  });
  expect(document?.id).toBeTruthy();
});

it('rejects files larger than the existing document limit', async () => {
  const file = new File([new Uint8Array(1024 * 1024 + 1)], 'large.pdf');
  await expect(readDocuments([file], 'user-1', 'Schedule')).rejects.toThrow(
    'Each document must be 1 MB or smaller.',
  );
});

it('archives attached files and reports metadata without a file', () => {
  const archive = documents.createDocumentArchive([
    {
      id: '1',
      name: 'notes.txt',
      kind: 'text/plain',
      sizeBytes: 5,
      addedAt: 'Today',
      dataUrl: 'data:text/plain;base64,SGVsbG8=',
    },
    { id: '2', name: 'missing.pdf', kind: 'PDF', sizeBytes: 1, addedAt: 'Today' },
  ]);

  expect(archive.missing).toBe(1);
  expect(archive.bytes).toBeDefined();
  const files = unzipSync(archive.bytes!);
  expect(Object.keys(files)).toEqual(['notes.txt']);
  expect(strFromU8(files['notes.txt']!)).toBe('Hello');
});

it('preserves documents with duplicate filenames in the archive', () => {
  const archive = documents.createDocumentArchive([
    {
      id: '1',
      name: 'notes.txt',
      kind: 'text/plain',
      sizeBytes: 1,
      addedAt: 'Today',
      dataUrl: 'data:text/plain;base64,QQ==',
    },
    {
      id: '2',
      name: 'notes.txt',
      kind: 'text/plain',
      sizeBytes: 1,
      addedAt: 'Today',
      dataUrl: 'data:text/plain;base64,Qg==',
    },
  ]);

  const files = unzipSync(archive.bytes!);
  expect(strFromU8(files['notes.txt']!)).toBe('A');
  expect(strFromU8(files['notes (2).txt']!)).toBe('B');
});

it('stores the selected category with each uploaded document', async () => {
  vi.stubGlobal(
    'FileReader',
    class {
      result = 'data:text/plain;base64,QQ==';
      onload?: () => void;
      readAsDataURL() {
        this.onload?.();
      }
    },
  );
  const [document] = await readDocuments([new File(['A'], 'schedule.txt')], 'user-1', 'Schedule');
  expect(document?.category).toBe('Schedule');
});
