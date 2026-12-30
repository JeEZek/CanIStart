import type { Noise } from '../../shared/noise.ts';
import { type Man, steps } from './crew/firemen.ts';
import type { Rescue } from './crew/rescue.ts';
import { FIRE } from './crew/stations.ts';
import type { Alarm } from './logic.ts';
import { BEDS } from './places.ts';
import { LANDS, THROWN } from './sock/escape.ts';
import type { Way } from './ways.ts';

const BELL: Way = { x: 0, z: 0 };
/** Here sleeps the one whom the sock hits. */
const BED: Way = { x: BEDS[1].x, z: BEDS[1].z };
/** The first stroke is over after so many steps, and after the last number nobody hears the bell any more. */
const RINGS = { from: 12, until: 78, loud: 0.4 };
/** A fireman makes a step after so many meters. */
const STEP = 0.62;
/** The next breath of the water comes after so many steps. */
const BREATH = { every: 44, first: 30 };

/** He swings on the sock, it slips, and with a pop it is out and the bell rings. */
export function noisesOfBell(before: Alarm, now: Alarm): readonly Noise[] {
  const { does, swing, strokes, outFor, him } = now;
  const [stroke] = strokes;
  const isStroke = stroke !== undefined && stroke !== before.strokes[0];
  if (outFor === 0) {
    const { angle, goods, isPushed } = swing;
    if (isStroke)
      return [{ name: 'alarm-slip', at: BELL, loud: 0.5 + 0.14 * (goods - Number(isPushed)) }];
    const isBelow = does === 'swings' && before.swing.angle * angle < 0;
    return isBelow ? [{ name: 'alarm-swing', at: him, loud: 0.35 + 0.16 * goods }] : [];
  }
  if (before.outFor === 0)
    return [
      { name: 'alarm-pop', at: BELL },
      { name: 'alarm-bell', at: BELL },
      { name: 'alarm-sock', at: BELL },
    ];
  if (outFor === steps(LANDS)) return [{ name: 'alarm-bed', at: BED }];
  if (outFor === steps(THROWN)) return [{ name: 'alarm-sock', at: BED, loud: 0.6 }];
  const isHeard = isStroke && outFor > RINGS.from && outFor < RINGS.until;
  return isHeard ? [{ name: 'alarm-bell', at: BELL, loud: RINGS.loud * stroke.loud }] : [];
}

function noiseOf(before: Man, now: Man): readonly Noise[] {
  const { x, z, does } = now;
  const at = { x, z };
  if (does !== before.does) {
    if (does === 'tumbles') return [{ name: 'alarm-fall', at }];
    if (does === 'hops out') return [{ name: 'alarm-step', at, loud: 1.2 }];
    if (does === 'lies down') return [{ name: 'alarm-bed', at, loud: 0.5 }];
  }
  const step = ({ way }: Man) => Math.floor(way / STEP);
  return step(now) === step(before) ? [] : [{ name: 'alarm-step', at }];
}

/** The firemen wake up, run and put out the fire. */
export function noisesOfFiremen(before: Rescue, now: Rescue): readonly Noise[] {
  if (now === before) return [];
  const [first, second] = now.men;
  const { x, z, does } = first;
  const all = [...noiseOf(before.men[0], first), ...noiseOf(before.men[1], second)];
  const isWet = does === 'gets wet';
  if (isWet && before.men[0].does !== does) all.push({ name: 'alarm-squirt', at: { x, z } });
  if ((isWet || does === 'sprays') && now.water % BREATH.every === BREATH.first)
    all.push({ name: 'alarm-water', at: { x: (x + FIRE.x) / 2, z: (z + FIRE.z) / 2 } });
  return all;
}
