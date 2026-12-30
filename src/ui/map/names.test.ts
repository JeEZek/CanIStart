import { expect, test } from 'vitest';
import { cutName } from './names.ts';

test.each([
  ['See the back of the house', ['See the back', 'of the house']],
  ['Eat the pizza', ['Eat the', 'pizza']],
  ['Find a real professor', ['Find a real', 'professor']],
  ['Pizza', ['Pizza']],
])('"%s" becomes lines of about the same length', (name, lines) => {
  expect(cutName(name)).toEqual(lines);
});
