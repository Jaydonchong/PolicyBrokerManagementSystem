import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { App } from './App';

afterEach(() => vi.unstubAllGlobals());

it('keeps desktop navigation in the header and provides mobile navigation', () => {
  vi.stubGlobal('localStorage', { getItem: () => 'active' });
  const markup = renderToStaticMarkup(
    <MemoryRouter initialEntries={['/dashboard']}>
      <App />
    </MemoryRouter>,
  );
  const header = markup.match(/<header class="app-header">([\s\S]*?)<\/header>/)?.[1] ?? '';
  const navigation =
    markup.match(
      /<aside[^>]*id="app-navigation"[\s\S]*?<nav aria-label="Main navigation">([\s\S]*?)<\/nav>/,
    )?.[1] ?? '';
  expect(header).toMatch(
    /<a[^>]*aria-label="Dashboard"[^>]*href="\/dashboard"[^>]*><img[^>]*src="[^"]*ims-logo\.svg"/,
  );
  expect(header).not.toContain('QBE Insurance');
  expect(header).toContain('aria-label="Main navigation"');
  expect(header).toMatch(/>Customers<\/a>[\s\S]*?>Settings<\/a>/);
  expect(markup).toContain('aria-controls="app-navigation"');
  expect(navigation).toContain('href="/dashboard"');
});

it('includes dashboard sections in the mobile navigation with the current section marked', () => {
  vi.stubGlobal('localStorage', { getItem: () => 'active' });
  const markup = renderToStaticMarkup(
    <MemoryRouter initialEntries={['/dashboard?section=quotes']}>
      <App />
    </MemoryRouter>,
  );
  const sidebar = markup.match(/<aside[^>]*id="app-navigation"[\s\S]*?<\/aside>/)?.[0] ?? '';
  expect(sidebar).toContain('aria-label="Dashboards"');
  expect(sidebar).toContain('class="eyebrow">Dashboards</span>');
  expect(sidebar.indexOf('>Settings</a>')).toBeLessThan(sidebar.indexOf('aria-label="Dashboards"'));
  expect(sidebar).toContain('href="/dashboard"');
  expect(sidebar).toMatch(/aria-current="page"[^>]*href="\/dashboard\?section=quotes"/);
  expect(sidebar).toContain('href="/dashboard?section=invoices"');
});

it('labels settings sections as Setting Groups on mobile and desktop', () => {
  vi.stubGlobal('localStorage', { getItem: () => 'active' });
  const markup = renderToStaticMarkup(
    <MemoryRouter initialEntries={['/settings/companies']}>
      <App />
    </MemoryRouter>,
  );
  const sidebar = markup.match(/<aside[^>]*id="app-navigation"[\s\S]*?<\/aside>/)?.[0] ?? '';
  const desktopNav =
    markup.match(/<nav class="settings-nav desktop-settings-nav"[\s\S]*?<\/nav>/)?.[0] ?? '';
  expect(sidebar).toContain('class="eyebrow">Setting Groups</span>');
  expect(desktopNav).toContain('class="eyebrow">Setting Groups</span>');
});

it('shows Agencies and Insurers in desktop and mobile settings navigation', () => {
  vi.stubGlobal('localStorage', { getItem: () => 'active' });
  const markup = renderToStaticMarkup(
    <MemoryRouter initialEntries={['/settings/companies']}>
      <App />
    </MemoryRouter>,
  );
  const sidebar = markup.match(/<aside[^>]*id="app-navigation"[\s\S]*?<\/aside>/)?.[0] ?? '';
  const desktopNav =
    markup.match(/<nav class="settings-nav desktop-settings-nav"[\s\S]*?<\/nav>/)?.[0] ?? '';
  for (const navigation of [sidebar, desktopNav]) {
    expect(navigation).toContain('>Agencies</a>');
    expect(navigation).toContain('>Insurers</a>');
  }
});

it('keeps Endorsements in mobile navigation only', () => {
  vi.stubGlobal('localStorage', { getItem: () => 'active' });
  const markup = renderToStaticMarkup(
    <MemoryRouter initialEntries={['/dashboard']}>
      <App />
    </MemoryRouter>,
  );
  const header = markup.match(/<header class="app-header">([\s\S]*?)<\/header>/)?.[1] ?? '';
  const sidebar = markup.match(/<aside[^>]*id="app-navigation"[\s\S]*?<\/aside>/)?.[0] ?? '';
  expect(header).not.toContain('href="/endorsements"');
  expect(sidebar).toContain('href="/endorsements"');
});
