import type { InvoiceItem } from './model';

function roundAmount(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function discountValue(item: InvoiceItem) {
  return item.discountValue ?? (item.referenceId ? Number(item.referenceId) : undefined);
}

export function isCompleteInvoiceItem(item: InvoiceItem) {
  if (item.type === 'DISCOUNTS') {
    const value = discountValue(item);
    return value !== undefined && Number.isFinite(value) && value > 0;
  }
  return Boolean(item.referenceId.trim());
}

export function invoiceItemAmount(item: InvoiceItem, subtotal: number) {
  if (!isCompleteInvoiceItem(item)) return 0;
  if (item.type === 'DISCOUNTS') {
    const value = discountValue(item) ?? 0;
    return -roundAmount(item.discountType === 'PERCENTAGE' ? (subtotal * value) / 100 : value);
  }
  const base = item.quantity * item.unitPrice;
  const modifier = item.modifierValue ?? 0;
  return roundAmount(
    base + (item.modifierType === 'PERCENTAGE' ? (base * modifier) / 100 : modifier),
  );
}

export function invoiceSubtotal(items: InvoiceItem[]) {
  return roundAmount(
    items.reduce(
      (sum, item) => sum + (item.type === 'DISCOUNTS' ? 0 : invoiceItemAmount(item, 0)),
      0,
    ),
  );
}

export function invoiceTotal(items: InvoiceItem[]) {
  const subtotal = invoiceSubtotal(items);
  return roundAmount(
    subtotal +
      items.reduce(
        (sum, item) => sum + (item.type === 'DISCOUNTS' ? invoiceItemAmount(item, subtotal) : 0),
        0,
      ),
  );
}
