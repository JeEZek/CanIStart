import { arc } from '../../core/curves.ts';
import { pop } from '../../shared/pop.ts';
import { dice } from '../dice.ts';
import type { Point } from '../map.ts';
import { reaches } from './arrow.ts';
import { clock, type Layer, SPANS } from './clock.ts';

const { cos, exp, max, min, sin } = Math;

/** How something looks while it comes. */
export interface Motion {
  /** So high it is above its place. */
  high: number;
  /** How wide and how tall it is, 1 is its real size. */
  wide: number;
  tall: number;
  leanX: number;
  leanZ: number;
}

/** In the end everything looks like this. */
export const createMotion = (): Motion => ({ high: 0, wide: 1, tall: 1, leanX: 0, leanZ: 0 });
const STANDS = createMotion();

/** What the arrow puts down, and how heavy it is: 0 is pulled out of the ground, 1 falls and does not bounce any more. */
const KINDS = {
  tree: { layer: 'trees', heavy: 0 },
  house: { layer: 'houses', heavy: 1 },
  furniture: { layer: 'houses', heavy: 0.5 },
  thing: { layer: 'things', heavy: 0.5 },
} as const;
export type Kind = keyof typeof KINDS;

export interface Start {
  /** In this moment it begins to come. */
  readonly at: number;
  readonly heavy: number;
  /** It swings to this side first, -1 or 1. */
  readonly side: number;
}

/** A tree needs so long until it is up, and everything else until it has fallen down. */
export const GROWS = 0.36;
const FALLS = { long: 0.16, high: 16 };
/** It bounces two times, so long each of them takes. */
const BOUNCES = [0.34, 0.2] as const;
/** After so many seconds nothing moves any more. */
const CALMS = 1.7;
/** Not all trees under the brush come at once. */
const LATER = 0.06;

const roll = dice(77);

/** When and how something of this kind comes to its place. */
export function planStart(kind: Kind, place: Point): Start {
  const { layer, heavy } = KINDS[kind];
  const side = roll() < 0.5 ? -1 : 1;
  const later = heavy > 0 ? -FALLS.long : roll() * LATER;
  return { at: reaches(layer, place) + later, heavy, side };
}

/** Has everything of this layer come, and does it stand still? */
export const isCalm = (layer: Layer): boolean => clock.value > SPANS[layer][1] + LATER + CALMS;

/** First it is flat, then somebody pulls it up. */
function grow(since: number, side: number, out: Motion): void {
  out.wide = pop(since / (GROWS * 0.5));
  out.tall = max(0.02, pop((since - GROWS * 0.35) / (GROWS * 0.8)));
  out.leanZ = exp(-since * 6) * sin(since * 24) * 0.12 * side;
}

/** After it has hit the ground it bounces, is squeezed and shakes. What is heavy only shakes. */
function land(since: number, { heavy, side }: Start, out: Motion): void {
  const light = 1 - heavy;
  const [first, second] = BOUNCES;
  if (since < first) out.high = arc(since / first) * (2.6 * light + 0.5);
  else if (since < first + second) out.high = arc((since - first) / second) * 0.7 * light;
  const squeezed = exp(-since * 8) * cos(since * 24);
  out.wide = 1 + 0.26 * squeezed;
  out.tall = 1 - 0.42 * squeezed;
  const shakes = exp(-since * 5) * sin(since * 30) * (0.1 + 0.05 * heavy);
  out.leanX = shakes * 0.4;
  out.leanZ = shakes * side;
}

/** Writes into `out` how it looks now. Before its start it is not there and has no size. */
export function motionOf(start: Start, out: Motion, now = clock.value): Motion {
  Object.assign(out, STANDS);
  const since = now - start.at;
  if (since <= 0) out.wide = out.tall = 0;
  else if (since > CALMS) return out;
  else if (start.heavy === 0) grow(since, start.side, out);
  else if (since > FALLS.long) land(since - FALLS.long, start, out);
  else {
    const part = since / FALLS.long;
    out.high = FALLS.high * (1 - part * part);
    out.wide = min(1, 0.5 + part);
    out.tall = out.wide * 1.15;
  }
  return out;
}
