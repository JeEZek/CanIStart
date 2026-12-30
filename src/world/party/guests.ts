import type { Role } from './cast.ts';

/** How far his arms are turned forward and out to the side, when they are up and when they hang down. */
type Arms = readonly [forward: number, out: number];
export interface Guest extends Role {
  readonly up: Arms;
  readonly low: Arms;
  /** In the file some of them lean back, because they pull. */
  readonly leans: number;
}

/** In the file their arms hold flowers, pull at a pizza or are up already. So everybody raises them in his own way. */
const BENT = { up: [-2, 0.12], low: [-0.7, 0], leans: 0 } as const;
const FISTS = { up: [-1.2, 0.12], low: [-0.1, 0], leans: 0.42 } as const;
const RAISED = { up: [0, 0], low: [1.6, 0.2], leans: 0 } as const;

/** Everybody who has got something repaired and is glad about it. */
export const GUESTS: readonly Guest[] = [
  { model: 'facade', bone: 'kid', ...RAISED },
  { model: 'professor', bone: 'prof', without: 'sign', ...RAISED },
  { model: 'professor', bone: 'fan2', ...BENT },
  { model: 'pizza', bone: 'guest0', ...FISTS },
  { model: 'pizza', bone: 'guest1', ...FISTS },
  { model: 'professor', bone: 'fan0', ...BENT },
  { model: 'professor', bone: 'fan1', ...BENT },
  { model: 'stairs', bone: 'man', ...RAISED },
  { model: 'pizza', bone: 'guest2', ...FISTS },
];
