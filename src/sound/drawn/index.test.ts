import { describe, expect, test } from 'vitest';
import { DRAWINGS, type Drawn, drawTake } from './index.ts';
import { loudnessOf } from './level.ts';
import { RATE } from './wave.ts';

const ZERO = -26;
const names = Object.keys(DRAWINGS) as Drawn[];

describe.each(names)('%s', (name) => {
  const { db, takes = 1 } = DRAWINGS[name];
  const all = Array.from({ length: takes }, (_, take) => drawTake(name, take));

  test('is as loud as it has to be, and never too loud for a loudspeaker', () => {
    for (const wave of all) {
      expect(20 * Math.log10(loudnessOf(wave))).toBeCloseTo(ZERO + db, 0);
      expect(wave.every((sample) => Math.abs(sample) <= 0.9)).toBe(true);
    }
  });

  test('begins and ends without a click, and is over soon', () => {
    for (const wave of all) {
      expect(Math.abs(wave[0] ?? 1)).toBeLessThan(0.02);
      expect(Math.abs(wave.at(-1) ?? 1)).toBeLessThan(0.001);
      expect(wave.length / RATE).toBeLessThan(2);
    }
  });

  test('sounds the same every time, and no two takes of it are equal', () => {
    expect(drawTake(name, 0)).toEqual(all[0]);
    expect(new Set(all.map((wave) => wave.join())).size).toBe(takes);
  });
});
