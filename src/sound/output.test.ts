import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { openOutput } from './output.ts';

/** A part of the way to the loudspeaker that only lets itself be connected. */
class Part {
  readonly gain = { setTargetAtTime: vi.fn() };
  connect(next: unknown): unknown {
    return next;
  }
}

/** A context of the browser that plays only when it is asked to. */
class Context {
  state = 'suspended';
  readonly sampleRate = 100;
  readonly currentTime = 0;
  readonly destination = {};
  readonly resume = vi.fn(() => Promise.resolve());
  createBuffer(_: number, length: number) {
    return { getChannelData: () => new Float32Array(length) };
  }
}

/** The output, and the state of its context, which the browser changes on its own. */
function openWith(state: string) {
  const output = openOutput();
  const context = output.context as unknown as Context;
  context.state = state;
  return { output, context };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.advanceTimersByTime(10_000);
  vi.stubGlobal('AudioContext', Context);
  for (const part of ['GainNode', 'DynamicsCompressorNode', 'ConvolverNode'])
    vi.stubGlobal(part, Part);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

// Safari has a word of its own for a phone call.
test.each(['suspended', 'interrupted'])('%s: the next press wakes it again', (state) => {
  const { output, context } = openWith(state);
  expect(output.isAwake).toBe(false);
  output.wake();
  expect(context.resume).toHaveBeenCalledOnce();
  // What happens until the browser plays is heard a moment later, but not if it does not play at all.
  expect(output.isAwake).toBe(true);
  vi.advanceTimersByTime(500);
  expect(output.isAwake).toBe(false);
  context.state = 'running';
  expect(output.isAwake).toBe(true);
});

test('whoever plays already is not woken', () => {
  const { output, context } = openWith('running');
  output.wake();
  expect(context.resume).not.toHaveBeenCalled();
});
