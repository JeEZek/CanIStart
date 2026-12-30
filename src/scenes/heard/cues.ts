import type { Noise } from '../../shared/noise.ts';

/** A noise of the story that always comes at the same moment. */
export interface Cue extends Noise {
  /** In seconds since the chapter has begun, and for the building since the yes. */
  readonly since: number;
}

/** What has come after one moment and not later than the other one. */
export const between = (cues: readonly Cue[], from: number, to: number): readonly Noise[] =>
  cues.filter(({ since }) => since > from && since <= to);

/** Of many moments only so many that each of them can be heard, at least `least` seconds after the one before. */
export function thinOut(moments: readonly number[], least: number): readonly number[] {
  const kept: number[] = [];
  for (const moment of [...moments].sort((one, other) => one - other))
    if (moment - (kept.at(-1) ?? Number.NEGATIVE_INFINITY) >= least) kept.push(moment);
  return kept;
}
