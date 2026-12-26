import type { EntityKind } from './model';

export const DIRECTORY_REFERENCE_MAX_LENGTH = 12;
export const DIRECTORY_REFERENCE_MIN_WIDTH = '12rem';
export const DIRECTORY_REFERENCE_FIXED_WIDTH = 'calc(12ch + 3.5rem)';

export function isDirectoryKind(kind: EntityKind) {
  return kind === 'customers' || kind === 'companies' || kind === 'suppliers';
}
