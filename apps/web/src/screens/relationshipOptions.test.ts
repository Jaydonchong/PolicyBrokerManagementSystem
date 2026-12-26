import { expect, it } from 'vitest';
import type { InsuranceRecord } from '../data/model';
import { relationshipOptions } from './relationshipOptions';

it('shows only the name and alias for user options', () => {
  const user: InsuranceRecord = {
    id: 'user-id',
    kind: 'users',
    name: 'Ben Wong',
    alias: 'benwong',
    reference: 'EMP-003',
  };

  expect(relationshipOptions([user], 'users')).toEqual([
    {
      value: 'user-id',
      label: 'Ben Wong',
      details: { id: 'user-id', showId: false },
      description: '@benwong',
    },
  ]);
});

it('shows Unsaved in place of the ID for a draft linked record', () => {
  const saved: InsuranceRecord = {
    id: 'saved-id',
    kind: 'policies',
    name: 'Saved',
    reference: 'P1',
  };
  const draft: InsuranceRecord = {
    id: 'draft-id',
    kind: 'policies',
    name: 'Draft',
    reference: 'P2',
  };
  const options = relationshipOptions([saved, draft], 'policies', [draft]);

  expect(options[0].details?.id).toBe('saved-id');
  expect(options[1].details).toEqual({ id: 'Unsaved', referenceId: 'P2' });
  expect(options[1].value).toBe('draft-id');
});
