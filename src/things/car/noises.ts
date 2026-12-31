import type { Noise } from '../../shared/noise.ts';
import { createStay } from '../../shared/stay.ts';
import { type Car, isRound } from './logic.ts';
import { type Spot, standAt } from './road.ts';

/** So many steps from one putt of the motor to the next one, when it hurries and when it strolls. */
const PUTTS = { hurries: 9, strolls: 17, fast: 4 };
/** So near one hears it, and for so many steps. */
const STAYS = { near: 11, steps: 600 };
/** Its leaps one always hears a little. */
const LEAPS = { up: 4, least: 0.4 };

/** The square wheels clatter and crack. As soon as they are round it honks, putters around and leaps. */
export function createNoises() {
  const stay = createStay(STAYS.near, STAYS.steps);

  function drive(before: Car, now: Car, him: Spot, at: Spot): readonly Noise[] {
    const stays = stay(Math.hypot(him.x - at.x, him.z - at.z));
    const loud = Math.max(LEAPS.least, stays);
    if (now.rise > before.rise && now.rise > LEAPS.up) return [{ name: 'car-leap', at, loud }];
    if (now.y > 0) return [];
    if (before.y > 0) return [{ name: 'car-land', at, loud }];
    const isFast = Math.abs(now.speed) > PUTTS.fast;
    if (now.steps % (isFast ? PUTTS.hurries : PUTTS.strolls) !== 0) return [];
    return [{ name: 'car-putt', at, loud: (isFast ? 0.85 : 0.6) * stays }];
  }

  return (before: Car, now: Car, him: Spot): readonly Noise[] => {
    const { x, z } = standAt(now.way);
    const at = { x, z };
    if (isRound(before)) return drive(before, now, him, at);
    const all: Noise[] = [];
    if (now.isPushed && !before.isPushed) all.push({ name: 'car-nudge', at, loud: 0.8 });
    const hit = Math.abs(now.hit);
    if (hit > 0) all.push({ name: 'car-stumble', at, loud: Math.min(1, 0.3 + hit * 0.28) });
    // With a stumble it cracks too, and one hears only the louder one.
    else if (now.grinds > before.grinds) all.push({ name: 'car-crack', at, loud: 0.8 });
    if (isRound(now)) all.push({ name: 'car-horn', at });
    return all;
  };
}
