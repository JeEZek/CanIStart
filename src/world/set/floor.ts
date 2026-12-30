import {
  abs,
  float,
  fract,
  fwidth,
  max,
  mix,
  positionWorld,
  smoothstep,
  vec2,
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
import { smooth } from '../../core/curves.ts';
import { keepsColour } from '../building/clay.ts';
import { clock, isBuilding, SPANS } from '../building/clock.ts';
import { drawOutline } from '../building/outline.ts';
import { FLOOR, HALF, PLAIN, WALL_TOP } from '../map.ts';
import { createCut } from './earth.ts';

/** Farther away the white air hides it. */
const ENDLESS = 900;
/** The thin lines from near, and the ones that are left from far away. A line as thin as `fades` of its cell is not seen any more. */
const CELLS = [
  { size: 1, strong: 0.9, fades: 0.045 },
  { size: 12, strong: 1, fades: 0.1 },
  { size: 120, strong: 1, fades: 0.1 },
];
/**
 * The low sun is orange, and in its light a white floor would be beige. So the floor is a little blue
 * and brighter than white, and then it looks like clean paper with a soft shadow on it.
 */
const PAPER = [3.05, 3.45, 3.4] as const;
/** So much light is left on the lines. */
const LINES = [0.1, 0.13, 0.18] as const;
/** The front edge of the land comes with its first hills, so many seconds after the ground, and it needs so long. */
const CUT = { from: SPANS.ground[0] + 0.75, long: 0.3 };

/**
 * How much one sees of the lines of a grid. Those that are too close together for the screen fade away. But those that run
 * away from us go on up to the horizon.
 */
function linesOf({ size, strong, fades }: (typeof CELLS)[number]): Node<'float'> {
  const place = positionWorld.xz.div(size);
  const pixel = fwidth(place);
  const away = abs(fract(place.sub(0.5)).sub(0.5)).div(pixel);
  const isClear = smoothstep(vec2(fades), vec2(fades * 4), pixel).oneMinus();
  const line = float(1.3).sub(away).clamp(0, 1).mul(isClear);
  return max(line.x, line.y).mul(strong);
}

function createWhiteFloor(): Mesh {
  const material = keepsColour(new MeshStandardNodeMaterial({ roughness: 0.95 }));
  const lines = CELLS.map(linesOf).reduce((one, other) => max(one, other));
  const paper = vec3(...PAPER);
  material.colorNode = drawOutline(paper.mul(mix(1, vec3(...LINES), lines)), paper);
  const floor = new Mesh(new CircleGeometry(ENDLESS, 48).rotateX(-Math.PI / 2), material);
  floor.position.y = FLOOR;
  floor.receiveShadow = true;
  return floor;
}

interface Floor {
  readonly view: Object3D;
  /** Shows what the camera sees of it. */
  show(camera: PerspectiveCamera): void;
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
    show(camera) {
      const high = smooth((clock.value - CUT.from) / CUT.long);
      const isOutside = seesOut(camera);
      cut.visible = high > 0 && isOutside;
      cut.scale.y = high;
      // From inside the land and the walls hide all of it.
      white.visible = isBuilding() || isOutside || camera.position.y > WALL_TOP;
    },
  };
}
