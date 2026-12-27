import { type Matrix4, Mesh, type Object3D, Vector3 } from 'three/webgpu';
import { expect, test, vi } from 'vitest';
import { readModels } from '../../tests/models.ts';
import { type Land, RUN_SPEED, standAt, walk } from '../core/walk.ts';
import { SIGN_NAME, solidSign } from '../shared/sign.ts';
import { plantForest } from '../world/forest.ts';
import { heightAt } from '../world/map.ts';
import { createSigns } from '../world/set/signs.ts';
import { EXTRAS_LOOKS, EXTRAS_ROOM, placeExtras } from './extras.ts';
import { PLACES, placeThings, ROOM } from './places.ts';

/** Boards draw their words on a canvas. Here nobody reads them. */
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });

const models = await readModels();
const things = placeThings(models);
const obstacles = [
  ...plantForest([...ROOM, ...EXTRAS_ROOM], EXTRAS_LOOKS).obstacles,
  ...things.obstacles,
  ...placeExtras(models).obstacles,
];

/** Whatever is farther away from a sign than this stands in nobody's way there. */
const NEAR = 10;
/** So far from the board he already runs at full speed, and he goes on for three seconds. */
const RUNS_UP = 1.5;
const STEPS = 180;
/** He runs at all these places of the board, as parts of its half, from the front and from behind. */
const PARTS = [-0.9, -0.7, -0.5, -0.3, -0.1, 0.1, 0.3, 0.5, 0.7, 0.9];
const SIDES = [1, -1];
const SLANTED = [30, 45, 60].flatMap((degrees) => [degrees, -degrees]);
/** The sticks of a board are not equally long. So much of each end only the longest ones reach. */
const UNEVEN = 0.05;

/** A sign as it stands in the world: half of its width and of its thickness as one sees them, and the real land around it. */
interface Sign {
  readonly half: number;
  readonly thick: number;
  readonly toWorld: Matrix4;
  readonly toSign: Matrix4;
  readonly land: Land;
}

function findSign(view: Object3D | undefined): Sign {
  const sign = view?.getObjectByName(SIGN_NAME);
  if (!(sign instanceof Mesh)) throw new Error('The robot has not put up a sign here.');
  sign.updateWorldMatrix(true, false);
  sign.geometry.computeBoundingBox();
  const { x: long = 0, z: thick = 0 } = sign.geometry.boundingBox?.max ?? {};
  const toWorld = sign.matrixWorld;
  const at = new Vector3().setFromMatrixPosition(toWorld);
  const land: Land = {
    heightAt: (x, z) => Math.max(heightAt(x, z), things.floorAt(x, z)),
    obstacles: obstacles.filter(({ x, z }) => Math.hypot(x - at.x, z - at.z) < NEAR),
  };
  return { half: long - UNEVEN, thick, toWorld, toSign: toWorld.clone().invert(), land };
}

/** Where he is after every step, seen from the sign: X leads along its board and Z away from it. 0 degrees are straight at it. */
function runAt({ half, toWorld, toSign, land }: Sign, side: number, degrees: number, part: number) {
  const slant = (degrees * Math.PI) / 180;
  const way = new Vector3(Math.sin(slant), 0, -side * Math.cos(slant));
  const from = new Vector3(part * half, 0, 0).addScaledVector(way, -RUNS_UP).applyMatrix4(toWorld);
  way.transformDirection(toWorld);
  const [speedX, speedZ] = [way.x * RUN_SPEED, way.z * RUN_SPEED];
  let him = { ...standAt(from.x, from.z, land), speedX, speedZ };
  return Array.from({ length: STEPS }, () => {
    him = walk(him, { right: way.x, ahead: -way.z, jump: false }, land);
    return new Vector3(him.x, 0, him.z).applyMatrix4(toSign);
  });
}

const runsAt = (sign: Sign, slants: readonly number[]) =>
  SIDES.flatMap((side) =>
    slants.flatMap((degrees) => PARTS.map((part) => runAt(sign, side, degrees, part))),
  );

const [edge, sky] = createSigns();
const SIGNS = [
  ...Object.keys(PLACES).map((name, i) => [name, things.all[i]?.thing.view] as const),
  ['at the front edge', edge] as const,
  ['at the painted sky', sky] as const,
];

test.each(SIGNS)('nobody runs through the sign of the robot: %s', (_, view) => {
  const sign = findSign(view);
  const trails = runsAt(sign, [0, ...SLANTED]);
  // No step is so long that he could be before the wood and then behind it.
  const beside = trails.flat().filter(({ x }) => Math.abs(x) < sign.half);
  expect(Math.min(...beside.map(({ z }) => Math.abs(z)))).toBeGreaterThan(sign.thick);
});

test.each(SIGNS)('whoever runs slanting at it slides along it and is not caught: %s', (_, view) => {
  const sign = findSign(view);
  const ends = runsAt(sign, SLANTED).flatMap((trail) => trail.slice(-1));
  // Beside its end something else may stand in his way, for example a chair.
  const caught = ends.filter(({ x, z }) => Math.abs(x) < sign.half * 0.7 && Math.abs(z) < 1);
  expect(caught).toEqual([]);
});

test('whoever runs straight up to the middle of a sign stays there and can read it', () => {
  const land: Land = { heightAt: () => 0, obstacles: solidSign({ x: 0, z: 0 }) };
  for (const x of [-0.4, -0.3, -0.1, 0, 0.1, 0.2, 0.4]) {
    let him = standAt(x, 2, land);
    for (let i = 0; i < 300; i++) him = walk(him, { right: 0, ahead: 1, jump: false }, land);
    expect(him.z).toBeGreaterThan(0.5);
    expect(Math.abs(him.x - x)).toBeLessThan(0.3);
  }
});
