import { expect, it } from 'vitest';
import { columnPopoverPosition } from './columnPopoverPosition';

it('opens above the trigger when there is more room above than below', () => {
  expect(
    columnPopoverPosition(
      { top: 650, bottom: 688, right: 900 },
      { width: 340, height: 400 },
      { width: 1024, height: 768 },
    ),
  ).toEqual({ left: 560, top: 245, maxHeight: 633 });
});

it('keeps the popover inside the viewport while opening below the trigger', () => {
  expect(
    columnPopoverPosition(
      { top: 40, bottom: 78, right: 250 },
      { width: 340, height: 300 },
      { width: 768, height: 800 },
    ),
  ).toEqual({ left: 12, top: 83, maxHeight: 705 });
});
