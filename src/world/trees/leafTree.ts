import { type BufferGeometry, IcosahedronGeometry, Vector3 } from 'three/webgpu';
import { dice } from '../dice.ts';
import { buildCards, buildCore, buildWood, type Card, join } from './cards.ts';
import { CELLS, LEAVES } from './picture.ts';

const CARDS = 300;
const CLUMPS = 13;
const BRANCHES = 9;
const CORE = { size: 0.68, light: 0.55 };
const GOLDEN_ANGLE = 2.4;
const FORK = new Vector3(0.05, 0.7, 0.02);
const TOP = new Vector3(-0.08, 1.4, 0.05);
const MIDDLE = new Vector3(0, 1.98, 0);

interface Clump {
  readonly at: Vector3;
  readonly radius: number;
}
const LARGE: Clump = { at: MIDDLE, radius: 0.88 };
/** So many of the cards first cover the side of the camera evenly, so that nobody can look into the crown. */
const COVER = 60;
/** This many parts of it look to the camera, the last ones are hidden. */
const FRONT = 0.75;

/** The crown is a heap of soft balls of leaves around a large one. */
function createClumps(roll: () => number): Clump[] {
  const small = Array.from({ length: CLUMPS }, (_, i) => {
    const up = (i + 0.5) / CLUMPS;
    const wide = Math.sqrt(1 - (up * 1.6 - 0.75) ** 2) * 0.68;
    const angle = i * GOLDEN_ANGLE + 1;
    const at = new Vector3(Math.cos(angle) * wide, 1.44 + up * 1.1, Math.sin(angle) * wide);
    return { at, radius: (0.44 + roll() * 0.16) * (1.12 - 0.35 * up) };
  });
  return [...small, LARGE];
}

/** Even places on the side of a ball that looks to the camera. */
function frontOf(part: number, i: number): Vector3 {
  const z = 1 - 2 * FRONT * part;
  const flat = Math.sqrt(1 - z * z);
  return new Vector3(Math.cos(i * GOLDEN_ANGLE) * flat, Math.sin(i * GOLDEN_ANGLE) * flat, z);
}

/** A round tree with leaves. */
export function buildLeafTree(): BufferGeometry {
  const roll = dice(9);
  const clumps = createClumps(roll);
  const cards = Array.from({ length: CARDS }, (_, i): Card => {
    const isCover = i < COVER;
    const { at, radius } = (isCover ? undefined : clumps[i % clumps.length]) ?? LARGE;
    // Nobody sees the leaves between the balls, so they grow at the outer sides, most of them towards the camera.
    const loose = new Vector3(roll() - 0.5, roll() - 0.4, roll() - 0.4)
      .addScaledVector(at.clone().sub(MIDDLE).normalize(), 0.3)
      .normalize();
    const out = isCover ? frontOf(i / COVER, i) : loose;
    const middle = at.clone().addScaledVector(out, radius * (0.7 + roll() * 0.3));
    const looks = out.add(new Vector3(roll() - 0.5, roll() - 0.3, roll() - 0.2)).normalize();
    const right = new Vector3(roll() - 0.5, roll() - 0.5, roll() - 0.5).cross(looks).normalize();
    const wide = 0.36 + roll() * 0.14;
    const deep = middle.distanceTo(MIDDLE);
    const light = Math.min(1.1, 0.25 + deep * 0.85) * Math.min(1.1, 0.72 + (middle.y - 1.4) * 0.3);
    return {
      middle,
      right: right.clone().multiplyScalar(wide),
      up: looks.cross(right).multiplyScalar(wide),
      around: at.clone().lerp(MIDDLE, 0.45),
      cell: LEAVES + (i % CELLS),
      light: [light, light],
    };
  });
  const wood = [
    buildWood(new Vector3(0, -0.2, 0), FORK, [0.13, 0.08], 5),
    buildWood(FORK, TOP, [0.08, 0.05], 4),
    ...clumps
      .slice(0, BRANCHES)
      .map(({ at }, i) =>
        buildWood(FORK.clone().lerp(TOP, i / BRANCHES), at.clone(), [0.035, 0.012], 3),
      ),
  ];
  // Its corners look away from its middle, so that it seems to be round.
  const inside = new IcosahedronGeometry(1, 1);
  inside.setAttribute('normal', inside.getAttribute('position').clone());
  inside.scale(CORE.size, CORE.size * 0.85, CORE.size).translate(...MIDDLE.toArray());
  return join([buildCore(inside, LEAVES, CORE.light), buildCards(cards), ...wood]);
}
