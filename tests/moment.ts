import { EMPTY_HANDS } from '../src/core/grab.ts';
import { STILL } from '../src/core/walk.ts';
import type { Moment } from '../src/scenes/heard/moment.ts';
import type { Noise } from '../src/shared/noise.ts';
import { groundAt } from '../src/world/map.ts';

/** He stands on the grass while the game runs. */
const QUIET: Moment = {
  story: { chapter: 'runs', steps: 100 },
  him: { ...STILL, x: -30, y: groundAt(-30, 36), z: 36 },
  act: null,
  grasp: EMPTY_HANDS,
  done: Array.from({ length: 8 }, () => false),
};

type Changes = Partial<Omit<Moment, 'him' | 'grasp'>> & {
  readonly him?: Partial<Moment['him']>;
  readonly grasp?: Partial<Moment['grasp']>;
};

/** A moment in which nothing happens but this. */
export const momentOf = ({ him, grasp, ...others }: Changes = {}): Moment => ({
  ...QUIET,
  ...others,
  him: { ...QUIET.him, ...him },
  grasp: { ...QUIET.grasp, ...grasp },
});

export const namesOf = (noises: readonly Noise[]) => noises.map(({ name }) => name);
