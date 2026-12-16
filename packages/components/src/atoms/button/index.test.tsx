import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Button } from '.';

describe('Button', () => {
  it('merges custom styles and exposes the disabled state', () => {
    const html = renderToStaticMarkup(
      <Button variant='secondary' isDisabled className='px-2'>
        Continue
      </Button>,
    );
    expect(html).toContain('disabled');
    expect(html).toContain('px-2');
    expect(html).not.toContain('px-6');
  });
});
