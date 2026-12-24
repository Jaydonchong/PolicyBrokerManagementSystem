import type { PrototypeData } from './model';
import { createSeedData } from './seed';

const STORAGE_KEY = 'qbe-insurance-prototype-v1';

export function loadPrototypeData(): PrototypeData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedData();
    const data: unknown = JSON.parse(raw);
    if (isPrototypeData(data)) return data;
  } catch {
    // Storage may be unavailable or contain an invalid value.
  }
  return createSeedData();
}

function isPrototypeData(value: unknown): value is PrototypeData {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<PrototypeData>;
  return (
    Array.isArray(data.records) &&
    Array.isArray(data.followUpOptions) &&
    Array.isArray(data.weeklyIssues)
  );
}

export function savePrototypeData(data: PrototypeData): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
