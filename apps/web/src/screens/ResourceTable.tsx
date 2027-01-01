import { TableList, type TableColumnLayout, type TableListProps } from '@qbe/ui';
import { useState } from 'react';
import { useInRouterContext, useSearchParams } from 'react-router-dom';
import { useCurrentUser } from '../data/CurrentUserContext';
import { loadTablePreferences, saveTablePreferences } from '../data/storage';

type ResourceTableProps<T> = TableListProps<T> & { queryPrefix?: string; preferenceKey?: string };

export function ResourceTable<T>({ preferenceKey, ...props }: ResourceTableProps<T>) {
  const user = useCurrentUser();
  if (!preferenceKey) return <SearchableResourceTable {...props} />;
  return (
    <PreferredResourceTable
      key={user.id + ':' + preferenceKey}
      userId={user.id}
      preferenceKey={preferenceKey}
      {...props}
    />
  );
}

function PreferredResourceTable<T>({
  userId,
  preferenceKey,
  ...props
}: ResourceTableProps<T> & { userId: string; preferenceKey: string }) {
  const [layout, setLayout] = useState<TableColumnLayout | null>(() =>
    loadTablePreferences(userId, preferenceKey),
  );
  const visibleKeys = layout
    ? [...layout.visibleKeys, ...props.visibleKeys.filter((key) => !layout.order.includes(key))]
    : props.visibleKeys;

  function saveLayout(next: TableColumnLayout) {
    if (!saveTablePreferences(userId, preferenceKey, next)) return false;
    setLayout(next);
    return true;
  }

  return (
    <SearchableResourceTable
      {...props}
      visibleKeys={visibleKeys}
      defaultVisibleKeys={props.visibleKeys}
      columnOrder={layout?.order}
      onColumnLayoutChange={saveLayout}
    />
  );
}

function SearchableResourceTable<T>({ queryPrefix = '', ...props }: ResourceTableProps<T>) {
  const inRouter = useInRouterContext();
  return inRouter ? (
    <RoutedResourceTable {...props} queryPrefix={queryPrefix} />
  ) : (
    <TableList {...props} />
  );
}

function RoutedResourceTable<T>({ queryPrefix = '', ...props }: ResourceTableProps<T>) {
  const [params, setParams] = useSearchParams();
  const searchKey = queryPrefix + 'q';
  return (
    <TableList
      {...props}
      searchValue={params.get(searchKey) ?? ''}
      onSearchChange={(value) =>
        setParams(
          (previous) => {
            const next = new URLSearchParams(previous);
            if (value) next.set(searchKey, value);
            else next.delete(searchKey);
            return next;
          },
          { replace: true },
        )
      }
    />
  );
}
