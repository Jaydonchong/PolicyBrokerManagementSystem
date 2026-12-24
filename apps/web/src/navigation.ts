import { entityKinds, type EntityKind } from './data/model';

export type Page = EntityKind | 'overview' | 'documents' | 'options' | 'controls';

export const settingsSections = ['companies', 'suppliers', 'users', 'options'] as const;
export type SettingsSection = (typeof settingsSections)[number];

export function isSettingsSection(page: Page): page is SettingsSection {
  return settingsSections.some((section) => section === page);
}

export function hashForPage(page: Page): string {
  return isSettingsSection(page) ? '#settings/' + page : '#' + page;
}

export function pageFromHash(hash: string): Page {
  const page = hash.slice(1);
  if (page === 'settings') return 'companies';
  const section = settingsSections.find((section) => page === 'settings/' + section);
  if (section) return section;
  return [...entityKinds, 'overview', 'documents', 'options', 'controls'].includes(page)
    ? (page as Page)
    : 'overview';
}
