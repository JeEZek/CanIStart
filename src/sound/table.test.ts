import { expect, test } from 'vitest';
import { SOUNDS } from './table.ts';
import { beginOf, RECORDINGS, takesOf } from './takes.ts';

const sounds = Object.entries(SOUNDS);

test.each(sounds)('%s can be heard', (_, sound) => {
  expect(takesOf(sound)).not.toHaveLength(0);
  expect(sound.loud).toBeGreaterThan(0);
  expect(sound.pitch).toBeGreaterThan(0);
});

test('every recording is needed, and no kind of them is missing', () => {
  const needed = sounds.flatMap(([, sound]) => ('recorded' in sound ? sound.recorded : []));
  const kinds = Object.keys(RECORDINGS).map((file) => file.slice('./recordings/'.length, -6));
  expect([...new Set(kinds)].sort()).toEqual([...new Set(needed)].sort());
});

test('finds the moment in which a recording begins', () => {
  const silence = Array.from({ length: 480 }, () => 0.001);
  expect(beginOf(Float32Array.from([...silence, 0.2, -0.3]), 48000)).toBeCloseTo(0.01);
  expect(beginOf(Float32Array.from([-0.2, 0]), 48000)).toBe(0);
  expect(beginOf(Float32Array.from(silence), 48000)).toBe(0);
});
