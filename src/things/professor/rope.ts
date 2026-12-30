import { Vector3 } from 'three/webgpu';
import { PEDESTAL_HIGH, RIM, STRAIGHT } from './places.ts';

/** A point of a strip, where it is now and where it was one step before. */
export interface Knot {
  readonly at: Vector3;
  readonly before: Vector3;
  /** Somebody holds it, or it sticks somewhere. Then the others have to follow. */
  isHeld: boolean;
}

/** Two points that are never closer to each other than `least`, and never farther away than `most`. */
interface Link {
  readonly one: Knot;
  readonly other: Knot;
  readonly least: number;
  readonly most: number;
}

/** Tape is stiff, so it curls and never folds: every second point keeps at least this distance, in gaps. */
const STIFF = 1.65;
/** Gravity in one step, and what the air leaves of its speed. */
const FALLS = 9.8 / 60 ** 2;
const AIR = 0.95;
/** So often all links are pulled right in one step. */
const ROUNDS = 12;
/** So high it lies on something, also on the stones of the square, and so high it goes over the rim. */
const LIES = 0.05;
const BENDS = 0.01;
/** So much of its speed the ground takes. */
const RUBS = 0.5;
/** The slab of the pedestal and its lower steps: how high they are and how far out. */
const STEPS = [
  { high: PEDESTAL_HIGH, out: RIM },
  { high: 0.08, out: 0.72 },
] as const;

const way = new Vector3();

function tie({ one, other, least, most }: Link, stretched: number): void {
  const free = Number(!one.isHeld) + Number(!other.isHeld);
  const long = way.subVectors(other.at, one.at).length();
  const wrong = long - Math.min(most * stretched, Math.max(least * stretched, long));
  if (free === 0 || wrong === 0) return;
  way.multiplyScalar(wrong / long / free);
  if (!one.isHeld) one.at.add(way);
  if (!other.isHeld) other.at.sub(way);
}

/** How far out from the middle line of the pedestal. */
const awayOf = ({ x, z }: Vector3): number => Math.hypot(Math.max(0, Math.abs(x) - STRAIGHT), z);

/** Between two points it goes over the rim of the pedestal and does not cut it off. */
function bendOver({ one, other }: Link): void {
  const from = awayOf(one.at);
  const to = awayOf(other.at);
  if (from >= RIM || to <= RIM || other.isHeld) return;
  const part = (RIM - from) / (to - from);
  const above = one.at.y + (other.at.y - one.at.y) * part - PEDESTAL_HIGH - BENDS;
  if (above < 0) other.at.y -= above / part;
}

/** It lies on the ground and on the pedestal. */
function stayOutside({ at, before }: Knot): void {
  for (const { high, out } of STEPS) {
    const away = awayOf(at);
    const above = high + LIES - at.y;
    if (above <= 0 || away >= out + LIES) continue;
    if (above < out - away) at.y = high + LIES;
    else at.z *= (out + LIES) / away;
    before.lerp(at, RUBS);
  }
  if (at.y >= LIES) return;
  at.y = LIES;
  before.lerp(at, RUBS);
}

interface Rope {
  readonly knots: readonly Knot[];
  /** One step: all points that nobody holds fall, and the links pull them back to each other. It is `stretched` times as long as at rest. */
  step(stretched?: number): void;
}

/** Something that bends like tape. Its points are `gap` away from each other when nobody pulls. */
export function createRope(places: readonly Vector3[], gap: number): Rope {
  const knots = places.map((at) => ({ at: at.clone(), before: at.clone(), isHeld: false }));
  const link = (step: number, least: number, most: number): Link[] =>
    knots.slice(step).map((other, i) => ({ one: knots[i] ?? other, other, least, most }));
  const neighbours = link(1, gap, gap);
  const links = [...neighbours, ...link(2, gap * STIFF, Number.POSITIVE_INFINITY)];
  return {
    knots,
    step(stretched = 1) {
      for (const { at, before, isHeld } of knots) {
        if (isHeld) continue;
        way.subVectors(at, before).multiplyScalar(AIR);
        before.copy(at);
        at.add(way);
        at.y -= FALLS;
      }
      for (let round = 0; round < ROUNDS; round++) for (const one of links) tie(one, stretched);
      for (const knot of knots) if (!knot.isHeld) stayOutside(knot);
      neighbours.forEach(bendOver);
    },
  };
}
