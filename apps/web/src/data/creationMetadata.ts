import { DEMO_DATE, type InsuranceRecord } from './model';

const earliestSeedDate = Date.parse('2025-01-10T00:00:00Z');
const dayMilliseconds = 86400000;

function recordHash(id: string): number {
  return Array.from(id).reduce((hash, character) => (hash * 31 + character.charCodeAt(0)) >>> 0, 0);
}

function missingCreationDate(record: InsuranceRecord): string {
  const latestDate = [record.issuingDate, record.securedDate, record.effectiveDate, DEMO_DATE]
    .filter(
      (date): date is string => Boolean(date) && Number.isFinite(Date.parse(date + 'T00:00:00Z')),
    )
    .sort()[0];
  const latest = Date.parse(latestDate + 'T00:00:00Z');
  const availableDays = Math.max(0, Math.floor((latest - earliestSeedDate) / dayMilliseconds));
  const offset = recordHash(record.id) % (Math.min(availableDays, 90) + 1);
  return new Date(latest - offset * dayMilliseconds).toISOString().slice(0, 10);
}

export function repairCreationMetadata(records: InsuranceRecord[]): InsuranceRecord[] {
  const users = records.filter((record) => record.kind === 'users');
  if (!users.length) return records;
  const userIds = new Set(users.map((user) => user.id));
  function selectUser(record: InsuranceRecord, date: string): string {
    const others = users.filter((user) => user.id !== record.id);
    const available = (others.length ? others : users).filter(
      (user) => !user.createdDate || user.createdDate <= date,
    );
    const candidates = available.length ? available : others.length ? others : users;
    return candidates[recordHash(record.id) % candidates.length].id;
  }

  let changed = false;
  const repaired = records.map((record) => {
    const createdDate = record.createdDate?.trim() || missingCreationDate(record);
    const createdBy =
      record.createdBy && userIds.has(record.createdBy)
        ? record.createdBy
        : selectUser(record, createdDate);
    const needsSecuredBy =
      record.kind === 'quotes' &&
      Boolean(record.securedDate) &&
      (!record.securedBy || !userIds.has(record.securedBy));
    if (createdDate === record.createdDate && createdBy === record.createdBy && !needsSecuredBy)
      return record;
    changed = true;
    return {
      ...record,
      createdDate,
      createdBy,
      ...(needsSecuredBy ? { securedBy: selectUser(record, record.securedDate!) } : {}),
    };
  });
  return changed ? repaired : records;
}
