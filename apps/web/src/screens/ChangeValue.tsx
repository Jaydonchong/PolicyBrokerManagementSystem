import './ChangeValue.css';

export function ChangeValue({
  previous,
  next,
}: {
  previous: string | null | undefined;
  next: string | null | undefined;
}) {
  return (
    <div className="change-values">
      {previous && (
        <div className="change-value change-value-removed">
          <span>Removed</span> <del>{previous}</del>
        </div>
      )}
      {next && (
        <div className="change-value change-value-added">
          <span>Added</span> <ins>{next}</ins>
        </div>
      )}
      {!previous && !next && <span>—</span>}
    </div>
  );
}
