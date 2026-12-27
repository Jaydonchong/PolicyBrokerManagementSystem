import { useId, useState } from 'react';
import { createPortal } from 'react-dom';

export function InvoiceDiscountTip() {
  const id = useId();
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);

  function show(element: HTMLButtonElement) {
    const bounds = element.getBoundingClientRect();
    setPosition({ left: bounds.left, top: bounds.bottom + 4 });
  }

  return (
    <>
      <button
        className="invoice-discount-tip"
        type="button"
        aria-label="Discount rules"
        aria-describedby={position ? id : undefined}
        onMouseEnter={(event) => show(event.currentTarget)}
        onMouseLeave={(event) => {
          if (document.activeElement !== event.currentTarget) setPosition(null);
        }}
        onFocus={(event) => show(event.currentTarget)}
        onClick={(event) => show(event.currentTarget)}
        onBlur={() => setPosition(null)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setPosition(null);
        }}
      >
        ⓘ
      </button>
      {position &&
        createPortal(
          <span
            id={id}
            role="tooltip"
            className="invoice-discount-tooltip"
            style={{
              left: `clamp(8px, ${position.left}px, calc(100vw - min(18rem, 100vw - 16px) - 8px))`,
              top: position.top,
            }}
          >
            Only one percentage discount is allowed per invoice. Percentage discounts apply before
            flat discounts.
          </span>,
          document.body,
        )}
    </>
  );
}
