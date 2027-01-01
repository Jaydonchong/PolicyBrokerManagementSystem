export interface TableColumnLayout {
  order: string[];
  visibleKeys: string[];
}

export function orderedColumns<T extends { key: string }>(columns: T[], order?: string[]): T[] {
  const byKey = new Map(columns.map((column) => [column.key, column]));
  const keys = [...new Set(['name', ...(order ?? []), ...columns.map((column) => column.key)])];
  const middle = keys.filter((key) => key !== 'name' && key !== 'actions');
  return ['name', ...middle, 'actions'].flatMap((key) => {
    const column = byKey.get(key);
    return column ? [column] : [];
  });
}
