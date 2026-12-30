import type { Noise, NoiseName } from '../../shared/noise.ts';
import { OPENS } from './friend.ts';
import type { Stairs } from './logic.ts';
import { isAtDoor } from './roll.ts';
import { DOOR, FIRST, spotAt } from './track.ts';

/** From one board of the ground to the next one, in meters. */
const BOARDS = 0.36;
/** While he leans against them they creak at these moments, and do not want to. */
const CREAKS = [0.4, 0.75];
/** Here lies the blanket of the picnic. */
const BLANKET = { x: 3.27, z: 1.2 };

/** What happens to the wheels in this step. */
function roll({ roll: before }: Stairs, { roll: now }: Stairs): readonly Noise[] {
  const { x, z } = spotAt(now.way);
  const say = (name: NoiseName, loud = 1): readonly Noise[] => [{ name, at: { x, z }, loud }];
  if (isAtDoor(now)) return isAtDoor(before) ? [] : say('stairs-bump', 0.6);
  if (now.arrival) return before.arrival ? [] : say('stairs-stop', now.arrival.high > 0 ? 0.5 : 1);
  if (now.way === FIRST && before.way > FIRST) return say('stairs-bump');
  if (now.speed !== 0 && before.speed === 0) return say('stairs-loose');
  const board = (way: number) => Math.floor(way / BOARDS);
  if (board(now.way) === board(before.way)) return [];
  return say('stairs-wheel', Math.min(1, 0.35 + Math.abs(now.speed) * 0.17));
}

/** What he does with them in this step. */
function ride(before: Stairs, now: Stairs): readonly Noise[] {
  const { x, z } = spotAt(now.roll.way);
  const at = { x, z };
  if (CREAKS.some((part) => now.strain >= part && before.strain < part))
    return [{ name: 'stairs-push', at, loud: 0.7 }];
  const stage = now.ride?.stage;
  if (stage === before.ride?.stage) return [];
  switch (stage) {
    case 'pushes':
      return [{ name: 'stairs-push', at }];
    case 'hops on':
      return [{ name: 'jump', loud: 0.8 }];
    case 'rides':
      return [{ name: 'step-stone', loud: 1.2 }];
    case 'flies':
      return [{ name: 'stairs-fly', at }];
    case 'sits':
      return [{ name: 'stairs-sit', at: BLANKET }];
    default:
      return [];
  }
}

/** They creak, roll over the boards and slam against the wall, and he flies to the picnic. */
export const noisesOf = (before: Stairs, now: Stairs): readonly Noise[] => [
  ...ride(before, now),
  ...roll(before, now),
];

/** The door behind them opens. `since` counts the seconds since the repair, one step ago and now. */
export function noiseOfDoor(before: number, since: number): readonly Noise[] {
  const { x, z } = spotAt(DOOR);
  const opens = before < OPENS.from && since >= OPENS.from;
  return opens ? [{ name: 'stairs-door', at: { x, z } }] : [];
}
