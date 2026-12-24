import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { TableList } from './TableList';

describe('TableList filters', () => {
  it('shows an accessible filter button without a count when no filters are applied', () => {
    const markup = renderToStaticMarkup(
      <TableList
        rows={[]}
        columns={[]}
        rowKey={() => ''}
        visibleKeys={[]}
        onVisibleKeysChange={() => {}}
        emptyMessage="No records"
        filters={{ count: 0, content: <span>Filter options</span> }}
      />,
    );

    expect(markup).toContain('aria-label="Filters"');
    expect(markup).toContain('aria-expanded="false"');
    expect(markup).not.toContain('q-filter-count');
  });

  it('shows the applied count on the filled filter button', () => {
    const markup = renderToStaticMarkup(
      <TableList
        rows={[]}
        columns={[]}
        rowKey={() => ''}
        visibleKeys={[]}
        onVisibleKeysChange={() => {}}
        emptyMessage="No records"
        filters={{ count: 3, content: <span>Filter options</span> }}
      />,
    );

    expect(markup).toContain('aria-label="Filters, 3 applied"');
    expect(markup).toContain('q-filter-active');
    expect(markup).toContain('<span class="q-filter-count">3</span>');
  });
});
