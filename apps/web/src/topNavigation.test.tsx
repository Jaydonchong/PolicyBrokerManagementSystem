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
  expect(header).toMatch(/<a[^>]*href="\/dashboard"[^>]*>[\s\S]*?QBE Insurance/);
  expect(header).toContain('aria-label="Main navigation"');
  expect(header).toMatch(/>Customers<\/a>[\s\S]*?>Settings<\/a>/);
  expect(markup).toContain('aria-controls="app-navigation"');
  expect(navigation).toContain('href="/dashboard"');
});
