import type { InsuranceRecord } from './model';

export function validateQuoteDates(record: InsuranceRecord): string | undefined {
  if (record.securedDate && record.expiryDate && record.securedDate > record.expiryDate) {
    return 'A quote cannot be secured after expiry.';
  }
  return undefined;
}
