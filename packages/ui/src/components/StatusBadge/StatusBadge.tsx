import './styles.scss';

export interface StatusBadgeProps {
  label: string;
  tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
}

export function StatusBadge({ label, tone }: StatusBadgeProps) {
  return <span className={`q-status q-status-${tone}`}>{label}</span>;
}
