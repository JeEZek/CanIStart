import { type Noise, type NoiseName, QUIET } from '../../shared/noise.ts';
import type { Guest } from './guest.ts';
import type { Cardboard } from './logic.ts';
import { beside } from './places.ts';
import { BOUNCES, BURST, DONE, SLAM, YANK } from './wayDown.ts';

/** The air below the board begins to blow so many steps before it is down. */
const BLOWS = 50;
/** How loud it hits the ground after each of its bounces. */
const AGAIN = [0.3, 0.14];
/** One hears it from where it stands, and later from where it lies. */
const STANDS = { x: 0, z: 0 };
const LIES = beside(0, 1.8);

/** While he pulls, the board knocks against its place with every swing. */
function pull({ haul: before }: Cardboard, { haul: now }: Cardboard): readonly Noise[] {
  if (!now.tug) return QUIET;
  if (!before.tug) return [{ name: 'take', loud: 0.8 }];
  const count = (swings: number) => Math.floor(swings / (Math.PI * 2));
  if (count(now.tug.swings) === count(before.tug.swings)) return QUIET;
  return [{ name: 'professor-knock', at: STANDS, loud: 0.5 + 0.5 * now.tug.won }];
}

/** He leaps out by himself, or he hops out because somebody wants to go on. */
const leavesHole = (guest: Guest | null): boolean =>
  guest?.fate === 'leaps out' || (guest?.fate === 'looks out' && guest.act.walker.rise > 0);

/** The photo board: he pulls, it falls, and somebody comes out of it or crawls away. */
export function noisesOf(before: Cardboard, now: Cardboard): readonly Noise[] {
  const { fallen, burst, guest } = now;
  if (fallen === 0) return pull(before, now);
  const at = fallen > YANK ? LIES : STANDS;
  const all: Noise[] = [];
  const say = (name: NoiseName, loud = 1) => all.push({ name, at, loud });
  const isAt = (step: number) => fallen >= step && before.fallen < step;
  if (isAt(1)) say('professor-tip');
  if (isAt(SLAM - BLOWS)) say('professor-fall');
  if (burst > 0 && before.burst === 0) say('professor-burst');
  if (isAt(BURST) && burst === 0) say('professor-paper', 0.5);
  let hits = SLAM;
  if (isAt(hits)) say('professor-slam');
  BOUNCES.forEach(({ steps }, i) => {
    hits += steps;
    if (isAt(hits)) say('professor-slam', AGAIN[i]);
  });
  if (leavesHole(guest) && !leavesHole(before.guest)) say('professor-paper');
  // The real one has leapt down from his pedestal.
  if (isAt(DONE)) all.push({ name: 'professor-land', at: STANDS });
  return all;
}
