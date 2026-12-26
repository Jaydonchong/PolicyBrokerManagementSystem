import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { ConfirmationDialog } from './ConfirmationDialog';

it('names the destructive action and offers cancellation', () => {
  const markup = renderToStaticMarkup(
    <ConfirmationDialog
      open
      onOpenChange={() => {}}
      title="Remove document?"
      description="Remove Policy.pdf from this browser?"
      confirmLabel="Remove document"
      onConfirm={() => {}}
    />,
  );

  expect(markup).toContain('Remove document?');
  expect(markup).toContain('Remove Policy.pdf from this browser?');
  expect(markup).toContain('>Cancel</button>');
  expect(markup).toContain('>Remove document</button>');
  expect(markup).toContain('aria-describedby=');
});
