import { matchRoutes } from 'react-router-dom';
import { entityKinds, type EntityKind } from './data/model';

export type Page = EntityKind | 'dashboard' | 'documents' | 'options' | 'controls';

export const settingsSections = ['companies', 'suppliers', 'users', 'options'] as const;
export type SettingsSection = (typeof settingsSections)[number];

export function isSettingsSection(page: Page | null): page is SettingsSection {
  return settingsSections.some((section) => section === page);
}

export function pathForPage(page: Page): string {
  return isSettingsSection(page) ? '/settings/' + page : '/' + page;
}

const pages: Page[] = ['dashboard', ...entityKinds, 'documents', 'options', 'controls'];
const routes: { path: string; page: Page; caseSensitive: boolean }[] = [
  { path: '/', page: 'dashboard', caseSensitive: true },
  { path: '/settings', page: 'companies', caseSensitive: true },
  ...pages.map((page) => ({ path: pathForPage(page), page, caseSensitive: true })),
];

export function pageFromPath(pathname: string): Page | null {
  return matchRoutes(routes, pathname)?.at(-1)?.route.page ?? null;
}
