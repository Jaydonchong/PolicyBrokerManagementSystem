import { zipSync } from 'fflate';
import type { StoredDocument } from './model';

export const MAX_DOCUMENT_SIZE = 1024 * 1024;

function readDocument(file: File, creatorId: string, category: string): Promise<StoredDocument> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve({
        id: crypto.randomUUID(),
        name: file.name,
        kind: file.type || 'File',
        category,
        sizeBytes: file.size,
        addedAt: new Date().toISOString(),
        createdBy: creatorId,
        dataUrl: String(reader.result),
      });
    reader.onerror = () => reject(new Error('A document could not be read.'));
    reader.readAsDataURL(file);
  });
}

export async function readDocuments(
  files: File[],
  creatorId: string,
  category: string,
): Promise<StoredDocument[]> {
  if (!category.trim()) throw new Error('Select a document category.');
  if (files.some((file) => file.size > MAX_DOCUMENT_SIZE)) {
    throw new Error('Each document must be 1 MB or smaller.');
  }
  return Promise.all(files.map((file) => readDocument(file, creatorId, category)));
}

export function downloadStoredDocument(document: StoredDocument): boolean {
  if (!document.dataUrl) return false;
  const link = window.document.createElement('a');
  link.href = document.dataUrl;
  link.download = document.name;
  link.click();
  return true;
}

export function createDocumentArchive(documents: StoredDocument[]) {
  const files: Record<string, Uint8Array> = Object.create(null);
  let missing = 0;
  let count = 0;
  for (const document of documents) {
    const data = document.dataUrl?.match(/^data:[^,]*;base64,([\s\S]*)$/i)?.[1];
    if (data === undefined) {
      missing++;
      continue;
    }
    let bytes: Uint8Array;
    try {
      bytes = Uint8Array.from(atob(data), (character) => character.charCodeAt(0));
    } catch {
      missing++;
      continue;
    }
    const name = document.name.split(/[\\/]/).pop() || 'document';
    const extension = name.lastIndexOf('.');
    const stem = extension > 0 ? name.slice(0, extension) : name;
    const suffix = extension > 0 ? name.slice(extension) : '';
    let uniqueName = name;
    let index = 2;
    while (uniqueName in files) uniqueName = `${stem} (${index++})${suffix}`;
    files[uniqueName] = bytes;
    count++;
  }
  return { bytes: count ? zipSync(files, { level: 0 }) : null, missing, count };
}

export function downloadStoredDocuments(documents: StoredDocument[]) {
  const archive = createDocumentArchive(documents);
  if (archive.bytes) {
    const url = URL.createObjectURL(
      new Blob([new Uint8Array(archive.bytes)], { type: 'application/zip' }),
    );
    const link = window.document.createElement('a');
    link.href = url;
    link.download = 'documents.zip';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return { downloaded: archive.count, missing: archive.missing };
}
