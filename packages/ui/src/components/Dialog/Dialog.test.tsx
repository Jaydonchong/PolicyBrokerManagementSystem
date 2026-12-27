import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Dialog } from './Dialog';

describe('Dialog', () => {
  it('includes the optional description and footer', () => {
    const markup = renderToStaticMarkup(
      <Dialog
        open
        onOpenChange={() => {}}
        title="Edit policy details"
        description="Update the policy information below."
        footer={<button type="button">Save</button>}
      >
        <p>Policy reference</p>
      </Dialog>,
    );

    expect(markup).toContain('Update the policy information below.');
    expect(markup).toContain('<footer');
    expect(markup).toContain('Save');
  });
});

it('names the dialog and close control when optional content is absent', () => {
  const markup = renderToStaticMarkup(
    <Dialog open={false} onOpenChange={() => {}} title="Policy details">
      <p>Policy reference</p>
    </Dialog>,
  );

  const titleId = markup.match(/aria-labelledby="([^"]+)"/)?.[1];
  expect(titleId).toBeTruthy();
  expect(markup).toContain(`<h2 id="${titleId}">Policy details</h2>`);
  expect(markup).toContain('aria-label="Close dialog"');
  expect(markup).not.toContain('aria-describedby');
  expect(markup).not.toContain('<footer');
});

it('exposes a full-height phone form variant', () => {
  const markup = renderToStaticMarkup(
    <Dialog open={false} onOpenChange={() => {}} title="New policy" variant="form">
      <p>Policy fields</p>
    </Dialog>,
  );
  expect(markup).toContain('class="q-dialog q-form-dialog"');
});
