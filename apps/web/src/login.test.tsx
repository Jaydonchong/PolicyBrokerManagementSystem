import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { App } from './App';
import { clearLogin, loadLogin, saveLogin } from './data/storage';

afterEach(() => vi.unstubAllGlobals());

it('shows the login form without credential captions', () => {
  vi.stubGlobal('localStorage', { getItem: () => null });
  const markup = renderToStaticMarkup(
    <MemoryRouter initialEntries={['/login']}>
      <App />
    </MemoryRouter>,
  );
  expect(markup).not.toContain('Continue as');
  expect(markup).not.toContain('Mock credentials');
  expect(markup).toContain('name="username"');
  expect(markup).toContain('type="password"');
  expect(markup).not.toContain('Main navigation');
});

it('shows the logged-in user in navigation after login', () => {
  vi.stubGlobal('localStorage', { getItem: () => 'active' });
  const markup = renderToStaticMarkup(
    <MemoryRouter initialEntries={['/dashboard']}>
      <App />
    </MemoryRouter>,
  );
  expect(markup).toContain('Logged in as');
  expect(markup).toContain('<strong>Ben Wong</strong>');
  expect(markup).toContain('Log out');
});

it('persists and clears the login in local storage', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  });
  expect(loadLogin()).toBeNull();
  saveLogin('01JGFJJZ01JCYPTFZR9WPW3W9Q');
  expect(storage.get('qbe-insurance-session')).toBe('01JGFJJZ01JCYPTFZR9WPW3W9Q');
  expect(loadLogin()).toBe('01JGFJJZ01JCYPTFZR9WPW3W9Q');
  clearLogin();
  expect(loadLogin()).toBeNull();
});
