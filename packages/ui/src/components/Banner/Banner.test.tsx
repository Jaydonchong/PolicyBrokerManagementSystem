import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Banner } from './Banner';

describe('Banner', () => {
  it.each(['info', 'warning', 'error'] as const)('renders the %s variant', (variant) => {
    const markup = renderToStaticMarkup(
      <Banner variant={variant} title="Policy update" subtext="Review the policy." />,
    );

    expect(markup).toContain(`q-banner-${variant}`);
    expect(markup).toContain(`${variant}: `);
    expect(markup).toContain('<strong>Policy update</strong>');
  });

  it('renders formatted subtext and an optional action', () => {
    const markup = renderToStaticMarkup(
      <Banner
        variant="warning"
        title="Policies expiring soon"
        subtext={
          <>
            <strong>3 policies</strong> expire in <em>7 days</em>.
          </>
        }
        action={<button type="button">Review policies</button>}
      />,
    );

    expect(markup).toContain('<strong>3 policies</strong> expire in <em>7 days</em>.');
    expect(markup).toContain('<button type="button">Review policies</button>');
  });
});
