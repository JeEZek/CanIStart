import { Vector3 } from 'three/webgpu';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Dust } from './dust.ts';
import type { Stairs } from './logic.ts';
import { isPushing } from './ride.ts';
import { isAtDoor } from './roll.ts';
import { type Beside, type Point, placeAt, spotAt } from './track.ts';

/** How fast the clouds fly away, in meters per second, and how wide they get. */
interface Kind {
  readonly fast: number;
  readonly size: number;
}

/** Behind his shoes while he pushes, and behind the wheels. */
const SLIPS: Kind = { fast: 1.9, size: 0.62 };
const ROLLS: Kind = { fast: 0.7, size: 0.7 };
/** When the stairs stop at the door, and when they fall back on all four wheels. */
const STOPS: Kind = { fast: 1.8, size: 0.95 };
const FALLS: Kind = { fast: 1.2, size: 0.8 };
/** Where he lands. So many clouds fly to all sides from there. */
const LANDS: Kind = { fast: 2, size: 0.65 };
const RING = 9;
/** So many steps pass between two clouds. */
const EVERY = 4;
/** From this speed on it is the wheels that raise dust, and not his shoes. */
const FAST = 1.4;
/** So far behind him his shoes are. */
const SHOES = 0.3;
const LEFT: readonly Beside[] = [
  { aside: -0.55, out: 0.5 },
  { aside: -0.55, out: 1.5 },
];
const RIGHT = LEFT.map(({ aside, out }) => ({ aside: -aside, out }));
/** No two clouds are equal: every one is turned so much against the last one. */
const NEXT = 2.4;

/** Decides once per step where dust flies up. */
export function createTrail(puff: Dust['puff']): (before: Stairs, stairs: Stairs) => void {
  const from = new Vector3();
  const speed = new Vector3();
  let clouds = 0;

  /** One cloud flies from here in this direction, 0 is along Z. */
  function raise({ x, z }: Point, direction: number, { fast, size }: Kind, now: number): void {
    const turn = ++clouds * NEXT;
    const to = direction + Math.sin(turn) * 0.5;
    from.set(x + Math.sin(turn * 1.7) * 0.08, 0.1, z + Math.cos(turn * 1.3) * 0.08);
    speed.set(Math.sin(to) * fast, 0.9 + 0.5 * Math.sin(turn * 2.1), Math.cos(to) * fast);
    puff(from, speed, size * (0.85 + 0.25 * Math.sin(turn * 3.1)), now);
  }

  function atWheels({ roll: { way } }: Stairs, wheels: readonly Beside[], kind: Kind, now: number) {
    const { turn } = spotAt(way);
    for (const wheel of wheels)
      raise(placeAt(way, wheel), turn + (Math.sign(wheel.aside) * Math.PI) / 2, kind, now);
  }

  return (before, stairs) => {
    const { roll, ride, steps } = stairs;
    const now = steps * STEP_SECONDS;
    if (roll.arrival && !before.roll.arrival) atWheels(stairs, [...LEFT, ...RIGHT], STOPS, now);
    if (isAtDoor(roll) && !isAtDoor(before.roll)) atWheels(stairs, LEFT, FALLS, now);
    if (ride?.stage === 'sits' && before.ride?.stage === 'flies')
      for (let i = 0; i < RING; i++) raise(ride.him, (i / RING) * Math.PI * 2, LANDS, now);
    if (steps % EVERY > 0) return;
    if (ride && isPushing(ride) && roll.speed < FAST) {
      const { x, z, turn } = ride.him;
      const shoes = { x: x - Math.sin(turn) * SHOES, z: z - Math.cos(turn) * SHOES };
      raise(shoes, turn + Math.PI, SLIPS, now);
    } else if (roll.speed > FAST) {
      const one = clouds % 2;
      atWheels(stairs, LEFT.slice(one, one + 1), ROLLS, now);
    }
  };
}
