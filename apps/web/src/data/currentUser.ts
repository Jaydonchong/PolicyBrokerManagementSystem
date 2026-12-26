import type { InsuranceRecord } from './model';

export const currentUser: InsuranceRecord = {
  id: '01JGFJJZ00ZCD91KA7PTP94YWF',
  kind: 'users',
  name: 'Ben Wong',
  alias: 'benwong',
  reference: 'EMP-003',
  status: 'Active',
  createdDate: '2025-01-10',
};

export const mayaUser: InsuranceRecord = {
  id: '01JGFJJZ00ZCD91KA7PTP94YWE',
  kind: 'users',
  name: 'Maya Tan',
  alias: 'mayatan',
  reference: 'EMP-001',
  status: 'Active',
  createdDate: '2025-01-10',
};

export const jaydonUser: InsuranceRecord = {
  id: '01JGFJJZ01JCYPTFZR9WPW3W9Q',
  kind: 'users',
  name: 'Jaydon Chong',
  alias: 'jaydonchong',
  reference: 'EMP-002',
  status: 'Active',
  createdDate: '2025-03-01',
};

const mockUsers = [currentUser, mayaUser, jaydonUser];

export function isMockUserId(id: string): boolean {
  return mockUsers.some((user) => user.id === id);
}

export function mockLoginUserId(username: string, password: string): string | null {
  if (password !== 'password') return null;
  const aliases: Record<string, string> = { maya: 'mayatan', jaydon: 'jaydonchong' };
  const alias = username.trim().replace(/^@/, '').toLowerCase();
  return mockUsers.find((user) => user.alias === (aliases[alias] ?? alias))?.id ?? null;
}

export const mockLoginUsers = mockUsers;
