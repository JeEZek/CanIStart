import {
  abs,
  float,
  fract,
  fwidth,
  max,
  min,
  mix,
  positionWorld,
  smoothstep,
  vec3,
} from 'three/tsl';
import {
  CircleGeometry,
  Group,
  Mesh,
  MeshStandardNodeMaterial,
  type Node,
  type Object3D,
  type PerspectiveCamera,
  Vector3,
} from 'three/webgpu';
import { landAt } from '../growth.ts';
import { FARTHEST, FLOOR, HALF, PLAIN, ROBOT, WALL_TOP } from '../map.ts';
import { createCut } from './earth.ts';

/** Farther away the white air hides it. */
const ENDLESS = 900;
/** The thin lines from near, and the ones that are left from high above. */
const CELLS = [
  { size: 1, strong: 1 },
  { size: 12, strong: 0.6 },
];
/**
 * The low sun is orange, and in its light a white floor would be beige. So the floor is a little blue
 * and brighter than white, and then it looks like clean paper with a soft shadow on it.
 */
const PAPER = [3.05, 3.45, 3.4] as const;
/** So much light is left on the lines. */
const LINES = [0.26, 0.31, 0.38] as const;

/** 1 on the lines of a grid. Lines that are too close together for the screen fade away. */
function linesOf(size: number): Node<'float'> {
  const place = positionWorld.xz.div(size);
  const pixel = fwidth(place);
  const away = abs(fract(place.sub(0.5)).sub(0.5)).div(pixel);
  const isLine = float(1).sub(min(away.x, away.y)).clamp(0, 1);
  return isLine.mul(smoothstep(0.08, 0.25, max(pixel.x, pixel.y)).oneMinus());
}

function createWhiteFloor(): Mesh {
  const material = new MeshStandardNodeMaterial({ roughness: 0.95 });
  const [near, far] = CELLS.map(({ size, strong }) => linesOf(size).mul(strong));
  const lines = max(near ?? 0, far ?? 0);
  material.colorNode = vec3(...PAPER).mul(mix(1, vec3(...LINES), lines));
  const floor = new Mesh(new CircleGeometry(ENDLESS, 48).rotateX(-Math.PI / 2), material);
  floor.position.y = FLOOR;
  floor.receiveShadow = true;
  return floor;
}

interface Floor {
  readonly view: Object3D;
  /** Shows what the camera sees of it. */
  grow(grown: number, camera: PerspectiveCamera): void;
}

const left = new Vector3();
const right = new Vector3();

/** Does the camera look over the front edge of the land, which runs straight across, or past one of its ends? */
function seesOut(camera: PerspectiveCamera): boolean {
  if (camera.position.z <= HALF) return false;
  left.set(-HALF, PLAIN, HALF).project(camera);
  right.set(HALF, PLAIN, HALF).project(camera);
  return left.y > -1 || left.x > -1 || right.x < 1;
}

/** The white floor that never ends and the cut at the front of the land. */
export function createFloor(): Floor {
  const white = createWhiteFloor();
  const cut = createCut();
  return {
    view: new Group().add(white, cut),
    grow(grown, camera) {
      const high = landAt(grown, HALF - ROBOT.z);
      const isOutside = seesOut(camera);
      cut.visible = high > 0 && isOutside;
      cut.scale.y = high;
      // From inside the land and the walls hide all of it.
      white.visible = landAt(grown, FARTHEST) < 1 || isOutside || camera.position.y > WALL_TOP;
    },
  };
}
