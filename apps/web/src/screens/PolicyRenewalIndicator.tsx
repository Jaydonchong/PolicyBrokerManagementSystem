import type { policyRenewalStatus } from '../data/model';
import './PolicyRenewalIndicator.css';

interface PolicyRenewalIndicatorProps {
  status: ReturnType<typeof policyRenewalStatus>;
}

export function PolicyRenewalIndicator({ status }: PolicyRenewalIndicatorProps) {
  if (status === '-') return status;
  return (
    <span
      className="policy-renewal-indicator"
      role="img"
      aria-label={status}
      title={status}
      tabIndex={0}
    >
      {status === 'Renewable' ? (
        <PolicyRenewalArrows />
      ) : (
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d={status === 'Renewed' ? 'M5 12l5 5L19 7' : 'M6 6l12 12M18 6 6 18'} />
        </svg>
      )}
    </span>
  );
}

export function PolicyRenewalArrows() {
  return <span className="policy-renewal-arrows" aria-hidden="true" />;
}
