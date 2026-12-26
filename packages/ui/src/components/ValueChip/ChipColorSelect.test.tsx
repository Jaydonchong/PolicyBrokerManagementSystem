import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { ChipColorSelect, isChipColor, ValueChip } from './ValueChip';

it('renders a named color square instead of a dropdown', () => {
  const markup = renderToStaticMarkup(
    <ChipColorSelect label="Color for Marine" value="blue" onChange={() => {}} />,
  );
  expect(markup).toContain('aria-label="Color for Marine"');
  expect(markup).toContain('q-value-chip-blue');
  expect(markup).not.toContain('<select');
});

it.each(['purple', 'yellow', 'orange', 'teal', 'pink'] as const)(
  'accepts the %s company color for saved chips',
  (color) => {
    expect(isChipColor(color)).toBe(true);
    expect(
      renderToStaticMarkup(<ValueChip label="Sample" color={color} variant="solid" />),
    ).toContain(`q-value-chip-solid q-value-chip-${color}`);
  },
);
