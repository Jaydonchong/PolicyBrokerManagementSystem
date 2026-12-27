import type { InsuranceRecord } from './model';

export const MAX_POLICY_URLS = 5;

export function policyUrls(record: InsuranceRecord): string[] {
  return record.urls ?? [record.url1, record.url2].filter((url): url is string => Boolean(url));
}
