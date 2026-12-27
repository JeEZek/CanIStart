import { MathUtils, type PerspectiveCamera, type Vector3 } from 'three/webgpu';
import { smooth } from '../core/curves.ts';
import { STEP_SECONDS } from '../core/steps.ts';
import { type Circle, RUN_SPEED, type Walker } from '../core/walk.ts';
import { between, follow, type Shot, shot } from '../world/camera.ts';
import { FLOOR, groundAt, HALF, isInside, SQUARE } from '../world/map.ts';
import type { Shots } from '../world/set/index.ts';

/**
 * The camera is low, because the evening sky is worth it. But then somebody who runs towards it only sees two
 * meters of the ground before him. So after a moment it rises and shows him where he runs, and it sinks again
 * when he turns around or stands. The speeds are parts of his full speed, the rest is counted in steps.
 */
const RISES = { towards: 0.5, stands: 0.2, after: 10, up: 50, down: 95 };

/** Closer to a painted wall one would look along it, and it would fill half of the picture. */
const FROM_WALL = 6;
/** So far beside the middle of the picture he may be, 1 is its edge. */
const ASIDE = 0.55;

/**
 * From the square and from the shore of the lake one sees far. There the camera looks up a little, up to the
 * lighthouse. So many meters around such a place it begins, and so much higher it looks 11 ahead of it.
 */
const VIEWS: readonly Circle[] = [
  { ...SQUARE, radius: 8 },
  { x: 24, z: 10, radius: 7 },
];
const LOOKS_UP = { begins: 7, high: 0.55 };

/** How much of a view there is, from 0 to 1. */
const viewAt = ({ x, z }: Walker): number =>
  Math.max(
    ...VIEWS.map((view) =>
      smooth(1 - (Math.hypot(x - view.x, z - view.z) - view.radius) / LOOKS_UP.begins),
    ),
  );

/** The camera stays so high above the ground, and so high above it runs the line from the visitor to the camera. */
const ABOVE = { eye: 1.8, line: 0.6 };
const PLACES_ON_THE_LINE = [0.15, 0.3, 0.45, 0.6, 0.8];

/** How much higher the camera has to stand, so that no hill is between it and the visitor. */
export function liftOverHill({ x, y, z }: Vector3, person: Walker): number {
  const ground = (atX: number, atZ: number) => (isInside(atX, atZ) ? groundAt(atX, atZ) : FLOOR);
  return PLACES_ON_THE_LINE.reduce(
    (lift, part) => {
      const line = person.y + (y - person.y) * part;
      const under = ground(person.x + (x - person.x) * part, person.z + (z - person.z) * part);
      return Math.max(lift, (under + ABOVE.line - line) / part);
    },
    Math.max(0, ground(x, z) + ABOVE.eye - y),
  );
}

/** Slower than this he does not get on, whatever he wishes. */
const STUCK = RUN_SPEED * STEP_SECONDS * 0.1;

interface Along {
  /** How far a painted wall pushes the visitor out of the middle of the picture: 1 is its right edge, -1 its left one. */
  readonly aside: number;
  /** One step of the visitor. */
  look(visitor: Walker): void;
  /** Where the camera should stand now. */
  shot(): Shot;
}

/** The camera goes along with the visitor. If it is calm it neither rises nor hurries ahead of him. */
export function createAlong(
  camera: PerspectiveCamera,
  isCalm: boolean,
  { behind, above }: Pick<Shots, 'behind' | 'above'>,
): Along {
  const base = shot([0, 0, 0], [0, 0, 0]);
  const here = shot([0, 0, 0], [0, 0, 0]);
  const lead = isCalm ? 0 : 1;
  let walker: Walker | null = null;
  let coming = 0;
  let risen = 0;
  let aside = 0;

  /** Whoever runs against a wall does not get on, so the camera must not hurry ahead of him. */
  function getsOn(visitor: Walker): Walker {
    const speedX = Math.abs(visitor.x - (walker?.x ?? 0)) < STUCK ? 0 : visitor.speedX;
    const speedZ = Math.abs(visitor.z - (walker?.z ?? 0)) < STUCK ? 0 : visitor.speedZ;
    return { ...visitor, speedX, speedZ };
  }

  function rise({ speedX, speedZ }: Walker): void {
    const isComing = speedZ > RUN_SPEED * RISES.towards;
    const isCrossing =
      !isComing &&
      speedZ > -RUN_SPEED * RISES.stands &&
      Math.abs(speedX) > RUN_SPEED * RISES.stands;
    coming = isComing ? coming + 1 : 0;
    if (coming > RISES.after) risen = Math.min(1, risen + 1 / RISES.up);
    else if (!isComing && !isCrossing) risen = Math.max(0, risen - 1 / RISES.down);
  }

  return {
    get aside() {
      return aside;
    },
    look(visitor) {
      walker = getsOn(visitor);
      if (!isCalm) rise(walker);
    },
    shot() {
      aside = 0;
      if (!walker) return behind;
      const to = follow(between(behind, above, risen, base), walker, lead, here);
      to.target.y += LOOKS_UP.high * viewAt(walker) * (1 - risen);
      if (!isInside(walker.x, walker.z)) return to;
      const wide = Math.tan((camera.fov / 2) * MathUtils.DEG2RAD) * camera.aspect * base.eye.z;
      const tooFar = Math.max(0, Math.abs(to.eye.x) - (HALF - FROM_WALL));
      aside = Math.sign(to.eye.x) * Math.min(tooFar / wide, ASIDE);
      to.eye.x -= aside * wide;
      to.target.x -= aside * wide;
      to.eye.y += liftOverHill(to.eye, walker);
      return to;
    },
  };
}
