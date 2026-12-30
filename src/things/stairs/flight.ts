import { arc, smooth } from '../../core/curves.ts';
import type { Walker } from '../../core/walk.ts';
import { lookTo, moveHim } from './body.ts';

/** Between the basket, the cup and the cake the blanket is free. There he looks at the camera. */
const SEAT = { x: 3.27, y: 0.13, z: 1.2, turn: 0.1 };
const FLIGHT_STEPS = 50;
/** First he goes on where the stairs went, then he comes down on the blanket. */
const PATH = { high: 1.55, on: 1.2 };
/** Shortly before he lands he has turned around himself once and stretches his legs. */
const TURNED = 0.86;
/** The blanket throws him up again a little. */
const BOUNCE = { high: 0.16, calms: 0.1, pace: 0.25 };

export const hasLanded = (steps: number): boolean => steps >= FLIGHT_STEPS;

/** How much of his somersault is done after so many steps, from 0 to 1. */
export const turnedAfter = (steps: number): number => Math.min(1, steps / FLIGHT_STEPS / TURNED);

/** On a soft curve from one number to another one. At first it goes towards `via`. */
const curve = (from: number, via: number, to: number, part: number): number =>
  from * (1 - part) ** 2 + 2 * via * part * (1 - part) + to * part ** 2;

/** The stairs have stopped, he has not. `from` is where he was then. */
export function fly(him: Walker, from: Walker, steps: number): Walker {
  const part = steps / FLIGHT_STEPS;
  const far = PATH.on / (Math.hypot(from.speedX, from.speedZ) || 1);
  const at = {
    x: curve(from.x, from.x + from.speedX * far, SEAT.x, part),
    z: curve(from.z, from.z + from.speedZ * far, SEAT.z, part),
  };
  const high = from.y + (SEAT.y - from.y) * part + PATH.high * arc(part);
  return moveHim(him, at, high, lookTo(from.turn, SEAT.turn, smooth(part)));
}

/** How high he is thrown up again, so many steps after he has landed. */
export const bounceAfter = (steps: number): number =>
  BOUNCE.high * Math.exp(-steps * BOUNCE.calms) * Math.abs(Math.sin(steps * BOUNCE.pace));

/** He sits on the blanket. */
export const sit = (him: Walker, steps: number): Walker =>
  moveHim(him, him, SEAT.y + bounceAfter(steps), SEAT.turn);
