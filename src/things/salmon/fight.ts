import { handsOf } from '../../core/grab.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { type Fish, follow, HALF, seenFrom, stayInPool, steer } from './fish.ts';

/** So far from its middle he can stand before it stretches, and so far it stretches at most. */
export const LEASH = { free: 0.75, most: 1.7 };
/** It swims away from him in jerks, and the farther it is stretched, the harder that drags it back. In meters per second. */
const SWIMS = { speed: 1.5, jerks: 0.8, drags: 1.9 };
/** It always swims a little to one side. So it drags him around in a circle if he only holds it. */
const ASIDE = 0.45;
const STEERING = 0.1;
/** Only from here on it costs it strength. */
const TIRES_FROM = 0.6;
/** Its nose whips from side to side, so far and so high, and in between it slaps the water. */
const WHIPS = { far: 0.45, high: 0.25 };
export const SLAPS_EVERY = 15;
/** The more tired it is, the farther it is out of the water. */
const COMES_OUT = 0.55;

/** One step of a slice that he has been holding by its tail for `held` steps. It needs `patience` steps of hard pulling. */
export function fight(fish: Fish, visitor: Walker, held: number, patience: number): Fish {
  const far = Math.hypot(fish.x - visitor.x, fish.z - visitor.z);
  const away = Math.atan2(fish.x - visitor.x, fish.z - visitor.z);
  const pull = Math.max(0, (far - LEASH.free) / (LEASH.most - LEASH.free));
  const stretch = Math.min(1, pull);
  const tired = fish.tired + Math.max(0, stretch - TIRES_FROM) / (1 - TIRES_FROM) / patience;

  const beat = (held / SLAPS_EVERY) * Math.PI;
  const turn = steer(fish.turn, away + ASIDE, STEERING);
  const swims = SWIMS.speed * (1 + SWIMS.jerks * Math.sin(beat * 2)) * STEP_SECONDS;
  const drags = SWIMS.drags * pull * STEP_SECONDS;
  const { x, z } = stayInPool({
    x: fish.x + Math.sin(turn) * swims - Math.sin(away) * drags,
    y: 0,
    z: fish.z + Math.cos(turn) * swims - Math.cos(away) * drags,
  });
  const place = { x, z, turn };
  const whip = Math.sin(beat);
  const high = Math.abs(whip) * WHIPS.high + tired * COMES_OUT;
  return {
    ...fish,
    ...place,
    tired,
    tail: follow(fish.tail, handsOf(visitor, stretch)),
    nose: follow(fish.nose, seenFrom(place, HALF, whip * WHIPS.far, high)),
  };
}
