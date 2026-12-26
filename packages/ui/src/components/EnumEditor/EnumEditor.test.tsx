import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { EnumEditor } from './EnumEditor';

it('shows the configured preset for each option', () => {
  const markup = renderToStaticMarkup(
    <EnumEditor
      options={[{ label: 'Marine', value: 'Marine' }]}
      colors={{ Marine: 'blue' }}
      onColorChange={() => {}}
      onAdd={() => {}}
      onRemove={() => {}}
    />,
  );
  expect(markup).toContain('q-value-chip-soft q-value-chip-blue');
  expect(markup).toContain('Color for Marine');
});
