import type { Point } from '../../core/grab.ts';
import { STEP_SECONDS } from '../../core/steps.ts';

/** The body of the car on its springs. It only shows what happens, nothing depends on it. */
export interface Cabin {
  /** How far the body leans along the road, how much it is pressed down, and how far it leans to the camera. And how fast. */
  readonly leans: Point;
  readonly leaning: Point;
}

const NOWHERE: Point = { x: 0, y: 0, z: 0 };
export const QUIET: Cabin = { leans: NOWHERE, leaning: NOWHERE };

/** How hard the springs are, how soon they are quiet, and how far a rope pulls the body out. */
const SPRINGS = { pull: 210, brake: 6.5, gives: 0.09 };
/** What a crash of the car does to the body. */
const SHAKEN = { along: 0.3, down: 0.4 };

/** What happens to the car in this step. */
interface Happens {
  /** How hard the rope pulls it, from -1 to 1. */
  readonly tension: number;
  /** How hard it has just crashed down. */
  readonly hit: number;
  /** How hard somebody has just run into it, along the road and from the side. */
  readonly bump: Pick<Point, 'x' | 'z'>;
}

function swing(at: number, speed: number, to: number, kick: number): readonly [number, number] {
  const { pull, brake } = SPRINGS;
  const next = speed + kick + ((to - at) * pull - speed * brake) * STEP_SECONDS;
  return [at + next * STEP_SECONDS, next];
}

export function shake({ leans, leaning }: Cabin, { tension, hit, bump }: Happens): Cabin {
  const along = hit * SHAKEN.along + bump.x;
  const [x, speedX] = swing(leans.x, leaning.x, tension * SPRINGS.gives, along);
  const [y, speedY] = swing(leans.y, leaning.y, 0, -Math.abs(hit) * SHAKEN.down);
  const [z, speedZ] = swing(leans.z, leaning.z, 0, bump.z);
  return { leans: { x, y, z }, leaning: { x: speedX, y: speedY, z: speedZ } };
}
