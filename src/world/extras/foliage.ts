import {
  Color,
  DoubleSide,
  IcosahedronGeometry,
  type InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardNodeMaterial,
  Vector3,
} from 'three/webgpu';
import { repeat } from '../../shared/many.ts';
import { clearUp } from '../../shared/seeThrough.ts';
import { carve, NO_WOOD } from '../../shared/wood.ts';
import { dice } from '../dice.ts';
import { createLeaf } from '../meadow/shapes.ts';

/** The bush is a heap of balls. */
const LUMPS = [
  { at: new Vector3(-0.76, 0.6, 0), radius: 0.53 },
  { at: new Vector3(0.56, 0.6, -0.06), radius: 0.55 },
  { at: new Vector3(-0.1, 0.74, -0.13), radius: 0.69 },
  { at: new Vector3(-0.46, 1.18, 0), radius: 0.5 },
  { at: new Vector3(0.27, 1.2, -0.13), radius: 0.52 },
  { at: new Vector3(-0.1, 0.5, 0.16), radius: 0.63 },
  { at: new Vector3(-0.07, 1.44, -0.13), radius: 0.4 },
];
const INSIDE = { size: 0.86, colour: 0x24401c };
/** Nobody ever sees it from behind, so nothing grows there. */
const BEHIND = -0.35;
/** Whatever lies deeper than this in another ball is hidden. */
const HIDDEN = 0.92;
const LOW = 0.03;

const LEAVES = { count: 790, size: 0.18, greens: [0x4f8a34, 0x6a9c3c, 0x3d7430, 0x86b048] };
const STARS = {
  count: 17,
  front: 0.25,
  apart: 0.36,
  size: 0.13,
  wide: 1.3,
  colour: 0xffb81f,
  shines: 2,
};
const FLAKES = { count: 260, size: 0.075, colours: [0xffc845, 0xff86c4, 0xa9dcff], shines: 2.2 };
const ARMS = 5;
const TWINKLE = { pace: 2.3, star: 0.16, turn: 0.12 };

/** Something small on the bush. In `frame` it lies in its zero point and looks up along Y. */
interface Spot {
  readonly at: Vector3;
  readonly frame: Matrix4;
}

/** The dark inside, for between the leaves. It also throws the shadow of the whole bush. */
export const createInside = () =>
  LUMPS.map(({ at, radius }) =>
    carve(new IcosahedronGeometry(radius * INSIDE.size, 1), INSIDE.colour, NO_WOOD).translate(
      ...at.toArray(),
    ),
  );

const anyWay = (roll: () => number) =>
  new Vector3(roll() - 0.5, roll() - 0.5, roll() - 0.5).multiplyScalar(2);

/** A place on the outer side of the heap. `high` 1 is its surface, `loose` says how much it leans to any side. */
function findSpot(roll: () => number, high: number, loose: number): Spot {
  for (;;) {
    const lump = LUMPS[Math.floor(roll() * LUMPS.length)];
    const out = anyWay(roll);
    if (!lump || out.length() > 1 || out.normalize().z < BEHIND) continue;
    const at = lump.at.clone().addScaledVector(out, lump.radius * high);
    const isHidden = LUMPS.some((other) => at.distanceTo(other.at) < other.radius * high * HIDDEN);
    if (isHidden || at.y < LOW) continue;
    const up = out.addScaledVector(anyWay(roll), loose).normalize();
    const right = anyWay(roll).cross(up).normalize();
    const frame = new Matrix4().makeBasis(right, up, right.clone().cross(up));
    return { at, frame: frame.setPosition(at) };
  }
}

/** Stars keep away from each other, and most of them look to the camera. */
function findStars(roll: () => number): Spot[] {
  const stars: Spot[] = [];
  while (stars.length < STARS.count) {
    const spot = findSpot(roll, 1.17, 0.15);
    const isFront = (spot.frame.elements[6] ?? 0) > STARS.front;
    const isFree = stars.every(({ at }) => at.distanceTo(spot.at) > STARS.apart);
    if (isFront && isFree) stars.push(spot);
  }
  return stars;
}

interface Foliage {
  readonly view: InstancedMesh;
  /** Lets the stars and the flakes twinkle, `now` is the time of the game in seconds. */
  draw(now: number): void;
}

/** Leaves, golden stars and glitter. All of them are the same folded leaf, so they cost one draw call. */
export function createFoliage(): Foliage {
  const roll = dice(31);
  // The stem is the zero point.
  const leaf = createLeaf().translate(0, 0, 0.5);
  const material = clearUp(new MeshStandardNodeMaterial({ roughness: 0.55, side: DoubleSide }));
  const stars = findStars(roll);
  const flakes = Array.from({ length: FLAKES.count }, () => findSpot(roll, 1.09, 0.5));
  const moving = stars.length * ARMS + flakes.length;
  const view = repeat(new Mesh(leaf, material), moving + LEAVES.count);
  // What is inside of it throws the shadow.
  view.castShadow = false;
  const place = new Matrix4();
  const part = new Matrix4();
  const colour = new Color();

  colour.set(STARS.colour).multiplyScalar(STARS.shines);
  for (let i = 0; i < stars.length * ARMS; i++) view.setColorAt(i, colour);
  flakes.forEach((_, i) => {
    colour.set(FLAKES.colours[i % FLAKES.colours.length] ?? 0).multiplyScalar(FLAKES.shines);
    view.setColorAt(stars.length * ARMS + i, colour);
  });
  for (let i = 0; i < LEAVES.count; i++) {
    const high = 0.84 + roll() * 0.24;
    const { at, frame } = findSpot(roll, high, 0.55);
    const size = LEAVES.size * (0.75 + roll() * 0.5);
    view.setMatrixAt(moving + i, frame.scale(new Vector3(size, size, size)));
    // Deep inside and near the ground it is darker.
    const light =
      (0.35 + (high - 0.84) * 3.2) * Math.min(1, 0.55 + at.y * 0.5) * (0.8 + roll() * 0.4);
    colour.set(LEAVES.greens[i % LEAVES.greens.length] ?? 0).multiplyScalar(light);
    view.setColorAt(moving + i, colour);
  }

  return {
    view,
    draw(now) {
      const beat = (i: number) => Math.sin(now * TWINKLE.pace + i * 2.4);
      stars.forEach(({ frame }, i) => {
        const size = STARS.size * (1 + beat(i) * TWINKLE.star);
        for (let arm = 0; arm < ARMS; arm++) {
          part.makeRotationY((arm / ARMS) * Math.PI * 2 + beat(i + 1) * TWINKLE.turn);
          place
            .multiplyMatrices(frame, part)
            .multiply(part.makeScale(size * STARS.wide, size, size));
          view.setMatrixAt(i * ARMS + arm, place);
        }
      });
      flakes.forEach(({ frame }, i) => {
        const size = FLAKES.size * Math.max(0, 0.65 + beat(i) * 0.5);
        view.setMatrixAt(
          stars.length * ARMS + i,
          place.multiplyMatrices(frame, part.makeScale(size, size, size)),
        );
      });
      view.instanceMatrix.needsUpdate = true;
    },
  };
}
