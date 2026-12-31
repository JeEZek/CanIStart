import { afterEach, expect, test, vi } from 'vitest';
import { createBank } from './bank.ts';
import type { Ready, Take } from './takes.ts';

const always = () => true;
const nameless = {} as Ready;

/** Files that write down when they are asked for and when they are there. */
function createShelf() {
  const order: string[] = [];
  const file = (name: string): Take => ({
    async load() {
      order.push(`${name} is asked for`);
      await Promise.resolve();
      order.push(`${name} is there`);
      return nameless;
    },
  });
  return { order, file };
}

afterEach(() => vi.unstubAllGlobals());

test('loads every file once, and never two at the same time', async () => {
  const { order, file } = createShelf();
  const [one, other] = [file('one'), file('other')];
  const bank = createBank();
  expect(bank.find(one)).toBeUndefined();
  // Somebody presses many keys, and every press asks for everything.
  await Promise.all([1, 2, 3].map(() => bank.prepare([one, other, one], always)));
  await bank.prepare([other], always);
  expect(order).toEqual([
    'one is asked for',
    'one is there',
    'other is asked for',
    'other is there',
  ]);
  expect(bank.find(other)).toBe(nameless);
});

test('a drawing never comes too late, because it is drawn at once', () => {
  const draw = vi.fn(() => nameless);
  const bank = createBank();
  const take = { draw };
  expect(bank.find(take)).toBe(nameless);
  expect(bank.find(take)).toBe(nameless);
  expect(draw).toHaveBeenCalledOnce();
});

test('a file that does not arrive only leaves its own noise out', async () => {
  const report = vi.fn();
  vi.stubGlobal('reportError', report);
  const lost = { load: () => Promise.reject(new Error('not there')) };
  const other = createShelf().file('other');
  const bank = createBank();
  await bank.prepare([lost, other], always);
  expect(bank.find(lost)).toBeUndefined();
  expect(bank.find(other)).toBe(nameless);
  expect(report).toHaveBeenCalledOnce();
});

test('a file that has not arrived is asked for again with the next press, but only once', async () => {
  vi.stubGlobal('reportError', vi.fn());
  let hasNetwork = false;
  const load = vi.fn(async () => {
    if (!hasNetwork) throw new Error('no network');
    return nameless;
  });
  const late = { load };
  const bank = createBank();
  await bank.prepare([late], always);
  expect(load).toHaveBeenCalledTimes(1);
  hasNetwork = true;
  await bank.prepare([late], always);
  await bank.prepare([late], always);
  expect(bank.find(late)).toBe(nameless);
  expect(load).toHaveBeenCalledTimes(2);
});

test('stops as soon as nobody wants to hear anything, and goes on later', async () => {
  let isWanted = true;
  const first: Take = {
    async load() {
      isWanted = false;
      return nameless;
    },
  };
  const second = createShelf().file('second');
  const bank = createBank();
  await bank.prepare([first, second], () => isWanted);
  expect(bank.find(first)).toBe(nameless);
  expect(bank.find(second)).toBeUndefined();
  await bank.prepare([first, second], always);
  expect(bank.find(second)).toBe(nameless);
});
