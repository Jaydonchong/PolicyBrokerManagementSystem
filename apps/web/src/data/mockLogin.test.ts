import { expect, it } from 'vitest';
import { mockLoginUserId } from './currentUser';

it.each([
  ['jaydon', '01JGFJJZ01JCYPTFZR9WPW3W9Q'],
  ['jaydonchong', '01JGFJJZ01JCYPTFZR9WPW3W9Q'],
  ['Maya', '01JGFJJZ00ZCD91KA7PTP94YWE'],
  ['@mayatan', '01JGFJJZ00ZCD91KA7PTP94YWE'],
  ['benwong', '01JGFJJZ00ZCD91KA7PTP94YWF'],
])('logs in %s with the mock password', (username, id) => {
  expect(mockLoginUserId(username, 'password')).toBe(id);
  expect(mockLoginUserId(username, 'incorrect')).toBeNull();
});
