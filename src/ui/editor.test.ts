import { expect, test, vi } from 'vitest';
import { createCursor } from './cursor.ts';
import { createEditor } from './editor.ts';

/** Something on the page, as far as nobody shows it. */
const createPart = () => ({
  className: '',
  ariaHidden: null,
  querySelector: () => null,
  querySelectorAll: () => [],
});

test('whoever listens to the page hears nothing of the program of the robot', () => {
  const parts: ReturnType<typeof createPart>[] = [];
  vi.stubGlobal('document', {
    body: { append: (part: ReturnType<typeof createPart>) => parts.push(part) },
    createElement: createPart,
  });
  createEditor({
    title: 'cool game',
    rows: ['worlds', 'checked', 'mistakes'],
    menu: [],
    chosen: '',
  });
  createCursor('Robot');
  expect(parts.length).toBeGreaterThan(5);
  const heard = parts.filter(({ ariaHidden }) => ariaHidden !== 'true');
  expect(heard.map(({ className }) => className)).toEqual([]);
});
