import { DEMO_DATE, type StoredDocument } from './model';

export const MAX_DOCUMENT_SIZE = 1024 * 1024;

function readDocument(file: File): Promise<StoredDocument> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve({
        id: crypto.randomUUID(),
        name: file.name,
        kind: file.type || 'File',
        sizeBytes: file.size,
        addedAt: DEMO_DATE,
        dataUrl: String(reader.result),
      });
    reader.onerror = () => reject(new Error('A document could not be read.'));
    reader.readAsDataURL(file);
  });
}

export async function readDocuments(files: File[]): Promise<StoredDocument[]> {
  if (files.some((file) => file.size > MAX_DOCUMENT_SIZE)) {
    throw new Error('Each document must be 1 MB or smaller.');
  }
  return Promise.all(files.map(readDocument));
}

export function downloadStoredDocument(document: StoredDocument): boolean {
  if (!document.dataUrl) return false;
  const link = window.document.createElement('a');
  link.href = document.dataUrl;
  link.download = document.name;
  link.click();
  return true;
}
