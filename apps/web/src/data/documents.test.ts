import { afterEach, expect, it, vi } from 'vitest';
import { DEMO_DATE } from './model';
import { readDocuments } from './documents';

afterEach(() => vi.unstubAllGlobals());

it('reads uploaded files with their metadata', async () => {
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
  const [document] = await readDocuments([
    new File(['Hello'], 'notes.txt', { type: 'text/plain' }),
  ]);
  expect(document).toMatchObject({
    name: 'notes.txt',
    kind: 'text/plain',
    sizeBytes: 5,
    addedAt: DEMO_DATE,
    dataUrl: 'data:text/plain;base64,SGVsbG8=',
  });
  expect(document?.id).toBeTruthy();
});

it('rejects files larger than the existing document limit', async () => {
  const file = new File([new Uint8Array(1024 * 1024 + 1)], 'large.pdf');
  await expect(readDocuments([file])).rejects.toThrow('Each document must be 1 MB or smaller.');
});
