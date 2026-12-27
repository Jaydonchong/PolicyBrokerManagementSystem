import type { InsuranceRecord } from './model';

export const MAX_POLICY_URLS = 5;

export function policyUrls(record: InsuranceRecord): string[] {
  return record.urls ?? [record.url1, record.url2].filter((url): url is string => Boolean(url));
}

export function policyLink(value: string) {
  const text = value.trim();
  if (!text || /\s/.test(text)) return undefined;
  const hasScheme = /^[a-z][a-z\d+.-]*:/i.test(text);
  if (!hasScheme && !text.split('/')[0].includes('.')) return undefined;
  try {
    const url = new URL(hasScheme ? text : 'https://' + text);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}
