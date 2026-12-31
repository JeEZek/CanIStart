import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createSpeaker } from './index.ts';
import { type Output, openOutput } from './output.ts';
import { playOnce } from './player.ts';

vi.mock('./output.ts', () => ({ openOutput: vi.fn() }));
vi.mock('./player.ts', () => ({ playOnce: vi.fn() }));
const prepare = vi.hoisted(() => vi.fn());
// Every take is there at once.
vi.mock('./bank.ts', () => ({
  createBank: () => ({ find: () => ({ begins: 0 }), prepare }),
}));

const HERE = { x: 0, z: 0 };
let press = (_event = {}) => {};

beforeEach(() => {
  vi.useFakeTimers();
  const output = { isAwake: true, wake: vi.fn(), turn: vi.fn() } as unknown as Output;
  vi.mocked(openOutput).mockReturnValue(output);
  vi.stubGlobal('addEventListener', (kind: string, listener: (event: object) => void) => {
    if (kind === 'click') press = (event = {}) => listener(event);
  });
});
afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const lastLoud = () => vi.mocked(playOnce).mock.lastCall?.[2].loud ?? 0;

test('before somebody presses something nothing is opened and nothing is played', () => {
  const speaker = createSpeaker();
  speaker.turn(true);
  speaker.step([{ name: 'step-path' }], HERE);
  expect(openOutput).not.toHaveBeenCalled();
  press();
  speaker.step([{ name: 'step-path' }], HERE);
  expect(openOutput).toHaveBeenCalledOnce();
  expect(playOnce).toHaveBeenCalledOnce();
});

test('every press asks for what is missing, but not a key that is only held', () => {
  createSpeaker().turn(true);
  press({ repeat: false });
  press({ repeat: true });
  expect(prepare).toHaveBeenCalledTimes(1);
  press({ repeat: false });
  expect(prepare).toHaveBeenCalledTimes(2);
});

test('with the sound off nothing is opened and nothing is played', () => {
  const speaker = createSpeaker();
  speaker.turn(false);
  press();
  speaker.play({ name: 'press' });
  expect(openOutput).not.toHaveBeenCalled();
  speaker.turn(true);
  speaker.play({ name: 'press' });
  expect(playOnce).toHaveBeenCalledOnce();
  speaker.turn(false);
  vi.advanceTimersByTime(1000);
  speaker.play({ name: 'press' });
  expect(playOnce).toHaveBeenCalledOnce();
});

test('what is far away is softer, and what is too soft is not played', () => {
  const speaker = createSpeaker();
  speaker.turn(true);
  press();
  speaker.step([{ name: 'step-stone', at: { x: 0, z: 1 } }], HERE);
  const near = lastLoud();
  vi.advanceTimersByTime(1000);
  speaker.step([{ name: 'step-stone', at: { x: 0, z: 20 } }], HERE);
  expect(lastLoud()).toBeLessThan(near / 2);
  vi.advanceTimersByTime(1000);
  speaker.step([{ name: 'step-stone', at: { x: 0, z: 60 } }], HERE);
  expect(playOnce).toHaveBeenCalledTimes(2);
});
