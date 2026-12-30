import { expect, test } from 'vitest';
import { AWAY, press, release } from './look.ts';

test('a short press leaves the map up, and the next one puts it away', () => {
  const up = release(press(AWAY, 1000), 1300);
  expect(up.isUp).toBe(true);
  // It also stays when he lets go of a key that has not raised it.
  expect(release(up, 5000)).toEqual(up);
  expect(press(up, 5000)).toEqual(AWAY);
});

test('whoever holds the key looks only as long as he holds it', () => {
  const held = press(AWAY, 1000);
  expect(held.isUp).toBe(true);
  expect(release(held, 1400)).toEqual(AWAY);
});

test('the key that has put it away does nothing more when he lets go of it', () => {
  const up = release(press(AWAY, 1000), 1300);
  expect(release(press(up, 5000), 6000)).toEqual(AWAY);
});
