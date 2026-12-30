import type { Grip } from '../../core/grab.ts';
import type { Walker } from '../../core/walk.ts';
import { REPAIRED } from './joy.ts';
import { dice } from './numbers.ts';
import { awayFrom, stayInside } from './pool.ts';
import { heldBy, type Input, type Lake } from './state.ts';
import { swarm } from './swarm.ts';
import type { Swimmer } from './swimmer.ts';
import { THROW } from './texts.ts';
import { dash, MOMENTS } from './throw.ts';
import { type Burst, burst, flowOn } from './water.ts';

/** With one press he gets to a slice that is so near. */
const REACH = 3.4;
/** Another slice must be so much nearer before he takes that one instead. */
const PREFERS = 0.8;
/** Whoever is so far away from where the lake has put him has been taken away by the story. */
const TAKEN = 0.6;
/** Whoever falls so fast onto the water makes a splash, in meters per second. */
const FALLS = 2;
/** So high over the slice the hint hangs. */
const HINT_HIGH = 0.75;
/** The water of a column comes down on whoever is so near, a moment later, and then drops fall from him. */
const WETS = { far: 3.2, after: 12, long: 170, every: 7 };
/** From farther away nobody sees a drop, and then not even a fish. */
const SEEN = { drops: 34, fish: 44 };

const isSlice = ({ isAlive, dive }: Swimmer): boolean => !isAlive && !dive;

/** The nearest slice. He does not change his mind because another one is a little nearer. */
function choose({ fish, target }: Lake, visitor: Walker): number {
  let best = -1;
  let least = Number.POSITIVE_INFINITY;
  fish.forEach((one, i) => {
    const away = awayFrom(one, visitor) - (i === target ? PREFERS : 0);
    if (!isSlice(one) || away >= least) return;
    best = i;
    least = away;
  });
  return best;
}

export const isRepaired = ({ isDone }: Lake): boolean => isDone;

export function gripOf({ him, fish, target }: Lake): Grip | null {
  const slice = fish[target];
  if (him || !slice || !isSlice(slice)) return null;
  const root = { x: slice.x, y: 0, z: slice.z };
  return { at: { ...root, y: HINT_HIGH }, root, free: 0, most: 3, isSoft: true, hint: THROW };
}

/** What he does. As soon as he is free again he can take the next one with the same press. */
function play(lake: Lake, input: Input): Lake {
  const { visitor, isHeld, wish } = input;
  const next = lake.him ? MOMENTS[lake.him.moment](lake, lake.him, input) : lake;
  const slice = next.fish[next.target];
  const isWanted = isHeld || wish.jump || wish.grabs === 'far';
  if (next.him || !isWanted || !slice || awayFrom(slice, visitor) >= REACH) return next;
  return dash(next, slice, visitor);
}

/** Drops fall from somebody who is wet. */
function dripFrom({ x, y, z }: Walker, steps: number): Burst[] {
  if (steps % WETS.every !== 0) return [];
  const aside = (dice(steps, 3) - 0.5) * 0.4;
  return [burst('drips', { x: x + aside, z }, 1, y + 0.35 + 0.3 * dice(steps, 4))];
}

/** One step: first he, then everything that swims, then the water. */
export function step(before: Lake, input: Input): Lake {
  const { visitor, heightAt } = input;
  const isHere = before.him && awayFrom(before.him.walker, visitor) < TAKEN;
  const lake = { ...before, him: isHere ? before.him : null, bursts: flowOn(before.bursts) };
  const target = heldBy(lake) < 0 ? choose(lake, visitor) : lake.target;
  const played = play({ ...lake, target }, input);
  const him = played.him?.walker ?? visitor;
  const now = swarm(played, him, heightAt);

  const fresh = now.wet > 0 ? dripFrom(him, now.steps) : [];
  const isDown = visitor.rise === 0 && visitor.y < 0;
  if (isDown && before.rise < -FALLS) fresh.push(burst('splash', visitor, 0.8));
  const isHit = now.bursts.some(
    (one) => one.kind === 'column' && one.age === WETS.after && awayFrom(one, him) < WETS.far,
  );
  const away = Math.hypot(visitor.x, visitor.z);
  return {
    ...now,
    bursts: away < SEEN.drops ? [...fresh, ...now.bursts] : [],
    joy: now.joy > 0 ? now.joy + 1 : 0,
    isDone: now.isDone || now.joy >= REPAIRED,
    wet: isHit ? WETS.long : Math.max(0, now.wet - 1),
    isSmall: away > SEEN.fish,
    rise: visitor.rise,
    steps: now.steps + 1,
  };
}

/** Kirill does it himself: wherever a slice swims the water leaps up, and a fish comes out. */
export function finish(lake: Lake): Lake {
  if (lake.isDone) return lake;
  const fish = lake.fish.map((one, i) => {
    if (!isSlice(one)) return one;
    const { x, z } = one;
    const to = stayInside({ x: x + (x > 2 ? -2.4 : 2.4), z: z - 0.6 });
    return { ...one, dive: { at: { x, z }, to, age: -8 * i - 1 } };
  });
  return { ...lake, him: null, isDone: true, fish };
}
