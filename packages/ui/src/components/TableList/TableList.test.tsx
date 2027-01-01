import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { TableList } from './TableList';

describe('TableList filters', () => {
  it('exposes sortable headers in the default order without making actions sortable', () => {
    const markup = renderToStaticMarkup(
      <TableList
        rows={[{ name: 'Marine' }]}
        columns={[
          { key: 'name', label: 'Name', render: (row) => row.name, sortValue: (row) => row.name },
          { key: 'actions', label: 'Actions', render: () => 'View' },
        ]}
        rowKey={(row) => row.name}
        visibleKeys={['name', 'actions']}
        onVisibleKeysChange={() => {}}
        emptyMessage="No records"
      />,
    );

    expect(markup).toContain('aria-sort="none"');
    expect(markup).toContain('type="button" class="q-table-sort"');
    expect(markup).not.toContain('↕');
    expect(markup).toContain('<th scope="col">Actions</th>');
  });

  it('names the icon-only Columns button accessibly', () => {
    const markup = renderToStaticMarkup(
      <TableList
        rows={[]}
        columns={[]}
        rowKey={() => ''}
        visibleKeys={[]}
        onVisibleKeysChange={() => {}}
        emptyMessage="No records"
      />,
    );

    expect(markup).toContain('aria-label="Columns"');
    const trigger = markup.match(/<button[^>]*aria-label="Columns".*?<\/button>/)?.[0];
    expect(trigger).toBeDefined();
    expect(trigger).toContain('<svg');
    expect(trigger).not.toContain('>Columns</button>');
  });

  it('places a search field before the filter control when searchable fields are supplied', () => {
    const markup = renderToStaticMarkup(
      <TableList
        rows={[{ name: 'Marine' }]}
        columns={[]}
        rowKey={(row) => row.name}
        visibleKeys={[]}
        onVisibleKeysChange={() => {}}
        emptyMessage="No records"
        searchFields={[(row) => row.name]}
        filters={{ count: 0, content: <span>Filter options</span> }}
      />,
    );

    expect(markup).toContain('type="search"');
    expect(markup.indexOf('type="search"')).toBeLessThan(markup.indexOf('aria-label="Filters"'));
  });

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

it('renders the saved column order while keeping Name first and Actions last', () => {
  const markup = renderToStaticMarkup(
    <TableList
      rows={[{ name: 'Marine' }]}
      columns={[
        { key: 'name', label: 'Name', hideable: false, render: (row) => row.name },
        { key: 'date', label: 'Date', render: () => 'Today' },
        { key: 'status', label: 'Status', render: () => 'Active' },
        { key: 'actions', label: 'Actions', hideable: false, render: () => 'View' },
      ]}
      rowKey={(row) => row.name}
      visibleKeys={['name', 'date', 'status', 'actions']}
      columnOrder={['actions', 'status', 'name', 'date']}
      onVisibleKeysChange={() => {}}
      emptyMessage="No records"
    />,
  );
  const header = markup.match(/<thead>.*?<\/thead>/)?.[0] ?? '';
  expect([...header.matchAll(/<th[^>]*>([^<]+)/g)].map((match) => match[1])).toEqual([
    'Name',
    'Status',
    'Date',
    'Actions',
  ]);
});
