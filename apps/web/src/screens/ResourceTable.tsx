import { TableList, type TableListProps } from '@qbe/ui';
import { useInRouterContext, useSearchParams } from 'react-router-dom';

type ResourceTableProps<T> = TableListProps<T> & { queryPrefix?: string };

export function ResourceTable<T>({ queryPrefix = '', ...props }: ResourceTableProps<T>) {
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
