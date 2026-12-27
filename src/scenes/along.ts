import { MathUtils, type PerspectiveCamera, type Vector3 } from 'three/webgpu';
import { RUN_SPEED, type Walker } from '../core/walk.ts';
import { between, follow, type Shot, shot } from '../world/camera.ts';
import { FLOOR, groundAt, HALF, isInside } from '../world/map.ts';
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

interface Along {
  /** How far a painted wall pushes the visitor out of the middle of the picture: 1 is its right edge, -1 its left one. */
  readonly aside: number;
  /** One step of the visitor. */
  look(visitor: Walker): void;
  /** Where the camera should stand now. */
  shot(): Shot;
}

/** The camera goes along with the visitor. If it is calm it never rises. */
export function createAlong(
  camera: PerspectiveCamera,
  isCalm: boolean,
  { behind, above }: Pick<Shots, 'behind' | 'above'>,
): Along {
  const base = shot([0, 0, 0], [0, 0, 0]);
  const here = shot([0, 0, 0], [0, 0, 0]);
  let walker: Walker | null = null;
  let coming = 0;
  let risen = 0;
  let aside = 0;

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
      walker = visitor;
      if (!isCalm) rise(visitor);
    },
    shot() {
      aside = 0;
      if (!walker) return behind;
      const to = follow(between(behind, above, risen, base), walker, here);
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
