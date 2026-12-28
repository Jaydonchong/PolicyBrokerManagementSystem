import { matchRoutes } from 'react-router-dom';
import { entityKinds, type EntityKind } from './data/model';

export type Page = EntityKind | 'dashboard' | 'documents' | 'options' | 'controls';

export const settingsSections = ['companies', 'suppliers', 'users', 'options'] as const;
export type SettingsSection = (typeof settingsSections)[number];

export const dashboardSections = [
  ['policies', 'Policy'],
  ['quotes', 'Quotes'],
  ['invoices', 'Invoice'],
] as const;
export type DashboardSection = (typeof dashboardSections)[number][0];

export function dashboardSectionFromParams(params: URLSearchParams): DashboardSection {
  const section = params.get('section');
  return section === 'quotes' || section === 'invoices' ? section : 'policies';
}

export function pathForDashboardSection(section: DashboardSection): string {
  return section === 'policies' ? '/dashboard' : '/dashboard?section=' + section;
}

export function isSettingsSection(page: Page | null): page is SettingsSection {
  return settingsSections.some((section) => section === page);
}

export function pathForPage(page: Page): string {
  return isSettingsSection(page) ? '/settings/' + page : '/' + page;
}

export function pathForRecord(record: { kind: EntityKind; id: string }): string {
  return pathForPage(record.kind) + '/' + encodeURIComponent(record.id);
}

const pages: Page[] = ['dashboard', ...entityKinds, 'documents', 'options', 'controls'];
const routes: { path: string; page: Page; caseSensitive: boolean }[] = [
  { path: '/', page: 'dashboard', caseSensitive: true },
  { path: '/settings', page: 'companies', caseSensitive: true },
  ...pages.map((page) => ({ path: pathForPage(page), page, caseSensitive: true })),
  ...entityKinds.map((page) => ({
    path: pathForPage(page) + '/:id',
    page,
    caseSensitive: true,
  })),
];

const recordRoutes = entityKinds.map((kind) => ({
  path: pathForPage(kind) + '/:id',
  kind,
  caseSensitive: true,
}));

export function recordFromPath(pathname: string): { kind: EntityKind; id: string } | null {
  const match = matchRoutes(recordRoutes, pathname)?.at(-1);
  return match?.params.id ? { kind: match.route.kind, id: match.params.id } : null;
}

export function pageFromPath(pathname: string): Page | null {
  return matchRoutes(routes, pathname)?.at(-1)?.route.page ?? null;
}
