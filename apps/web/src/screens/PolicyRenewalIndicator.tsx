import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { policyRenewalStatus } from '../data/model';
import './PolicyRenewalIndicator.css';

interface PolicyRenewalIndicatorProps {
  status: ReturnType<typeof policyRenewalStatus>;
}

export function PolicyRenewalIndicator({ status }: PolicyRenewalIndicatorProps) {
  const tooltipId = useId();
  const indicator = useRef<HTMLSpanElement>(null);
  const [position, setPosition] = useState<{
    left: number;
    top: number;
    placement: 'above' | 'below';
  } | null>(null);
  const isOpen = position !== null;

  useEffect(() => {
    if (!isOpen) return;
    const updatePosition = () => {
      if (indicator.current) setPosition(tooltipPosition(indicator.current));
    };
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [isOpen]);

  function showTooltip(element: HTMLElement) {
    setPosition(tooltipPosition(element));
  }

  if (status === '-') return status;
  return (
    <span
      ref={indicator}
      className="policy-renewal-indicator"
      role="img"
      aria-label={status}
      aria-describedby={position ? tooltipId : undefined}
      tabIndex={0}
      onMouseEnter={(event) => showTooltip(event.currentTarget)}
      onMouseLeave={(event) => {
        if (document.activeElement !== event.currentTarget) setPosition(null);
      }}
      onFocus={(event) => showTooltip(event.currentTarget)}
      onBlur={() => setPosition(null)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') setPosition(null);
      }}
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
      {position &&
        createPortal(
          <span
            id={tooltipId}
            role="tooltip"
            className="policy-renewal-tooltip"
            data-placement={position.placement}
            style={{
              left: `clamp(72px, ${position.left}px, calc(100vw - 72px))`,
              top: position.top,
            }}
          >
            <span>{status}</span>
          </span>,
          document.body,
        )}
    </span>
  );
}

function tooltipPosition(element: HTMLElement) {
  const bounds = element.getBoundingClientRect();
  const placement = bounds.top >= 36 ? 'above' : 'below';
  return {
    left: bounds.left + bounds.width / 2,
    top: placement === 'above' ? bounds.top : bounds.bottom,
    placement,
  } as const;
}

export function PolicyRenewalArrows() {
  return <span className="policy-renewal-arrows" aria-hidden="true" />;
}
