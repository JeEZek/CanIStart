import { expect, test } from 'vitest';
import { PULLS, pull, type Slip, slide, stuck } from './slip.ts';

function wait(sock: Slip, steps: number): Slip {
  let next = sock;
  for (let i = 0; i < steps; i++) next = slide(next);
  return next;
}

const pulled = (times: number): Slip =>
  Array.from({ length: times }).reduce<Slip>((sock) => pull(wait(sock, 60)), stuck);

test('every pull but the last moves the sock by a clear step, and it stays there', () => {
  for (let times = 1; times < PULLS; times++) {
    const sock = pulled(times);
    expect(sock.slipped - pulled(times - 1).slipped).toBeGreaterThan(0.25);
    expect(sock.slipped).toBeLessThan(1);
    expect(wait(sock, 600).slipped).toBe(sock.slipped);
  }
});

test('after the last pull it slides out alone', () => {
  expect(wait(pulled(PULLS), 120).slipped).toBe(1);
});

test('two pulls at once count as one', () => {
  const once = pulled(1);
  expect(pull(once)).toBe(once);
});
