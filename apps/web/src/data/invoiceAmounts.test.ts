import { describe, expect, it } from 'vitest';
import { hasMultiplePercentageDiscounts, invoiceTotal } from './invoiceAmounts';
import type { InvoiceItem } from './model';

const line: InvoiceItem = {
  id: 'line',
  type: 'POLICY',
  referenceId: 'policy',
  description: '',
  quantity: 1,
  unitPrice: 200,
};

function discount(
  id: string,
  discountType: InvoiceItem['discountType'],
  discountValue: number,
): InvoiceItem {
  return {
    id,
    type: 'DISCOUNTS',
    referenceId: '',
    description: '',
    quantity: 1,
    unitPrice: 0,
    discountType,
    discountValue,
  };
}

describe('invoice discounts', () => {
  it('applies the percentage before flat discounts regardless of row order', () => {
    const flat = discount('flat', 'FLAT', 20);
    const percentage = discount('percentage', 'PERCENTAGE', 10);
    expect(invoiceTotal([line, flat, percentage])).toBe(160);
    expect(invoiceTotal([percentage, line, flat])).toBe(160);
  });

  it('allows multiple flat discounts but rejects multiple percentage discounts', () => {
    const flat = discount('flat', 'FLAT', 20);
    const percentage = discount('percentage', 'PERCENTAGE', 10);
    expect(hasMultiplePercentageDiscounts([line, flat, flat, percentage])).toBe(false);
    expect(hasMultiplePercentageDiscounts([line, percentage, percentage])).toBe(true);
  });
});
