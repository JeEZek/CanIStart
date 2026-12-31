import { afterEach, expect, test, vi } from 'vitest';
import { createArrowKey } from './arrowKey.ts';

afterEach(() => vi.unstubAllGlobals());

test.each([
  [320, '-1px', '56px'],
  [360, '180px', '180px'],
  [360, '326px', '304px'],
])(
  'on a page %s pixels wide the key at %s stands at %s, so its edge is never cut off',
  (width, wanted, stands) => {
    const key = { style: { translate: '' } };
    vi.stubGlobal('document', { createElement: () => key, body: { append: () => {} } });
    vi.stubGlobal('innerWidth', width);
    createArrowKey().draw(Number.parseInt(wanted, 10), 400);
    expect(key.style.translate).toBe(`${stands} 400px`);
  },
);
