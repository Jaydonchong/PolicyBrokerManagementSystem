import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('Settings option values', () => {
  it('shows insurance class values in their own section', () => {
    const markup = renderToStaticMarkup(
      createElement(MemoryRouter, { initialEntries: ['/settings/options'] }, createElement(App)),
    );
    expect(markup).toContain('<h2>Insurance class</h2>');
    expect(markup).toContain('>Car<');
    expect(markup).toContain('>Marine<');
    expect(markup).toContain('>Motor<');
    expect(markup).not.toContain('<h2>Quote follow-up</h2>');
  });
  it('shows each configurable record option group separately', () => {
    const markup = renderToStaticMarkup(
      createElement(MemoryRouter, { initialEntries: ['/settings/options'] }, createElement(App)),
    );
    for (const label of [
      'User access',
      'User status',
      'Renewable',
      'Invoice status',
      'Endorsement type',
    ]) {
      expect(markup).toContain(`<h2>${label}</h2>`);
    }
  });
});
