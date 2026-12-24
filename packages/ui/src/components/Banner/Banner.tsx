import type { ReactNode } from 'react';
import './styles.scss';

export interface BannerProps {
  variant: 'info' | 'warning' | 'error';
  title: string;
  subtext: ReactNode;
  action?: ReactNode;
}

const icons = {
  info: 'M12 11v5m0-8h.01',
  warning: 'M12 9v4m0 4h.01',
  error: 'm9 9 6 6m0-6-6 6',
};

export function Banner({ variant, title, subtext, action }: BannerProps) {
  return (
    <div className={`q-banner q-banner-${variant}`}>
      <svg
        className="q-banner-icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {variant === 'warning' ? (
          <path d="M12 3 2 21h20L12 3Z" />
        ) : (
          <circle cx="12" cy="12" r="9" />
        )}
        <path d={icons[variant]} />
      </svg>
      <div className="q-banner-content">
        <span className="q-sr-only">{variant}: </span>
        <strong>{title}</strong>
        <div>{subtext}</div>
      </div>
      {action && <div className="q-banner-action">{action}</div>}
    </div>
  );
}
