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
  Color,
  Group,
  Mesh,
  MeshStandardMaterial,
  MeshStandardNodeMaterial,
  type Node,
  type Object3D,
} from 'three/webgpu';
import { GRID, WATER, WHITE } from '../../shared/colours.ts';
import { BAY, FLOOR, LAKE, LAKE_REACH } from '../map.ts';

/** Farther away the white air hides it. */
const ENDLESS = 900;
/** The thin lines from near, and the ones that are left from high above. */
const CELLS = [
  { size: 1, strong: 1 },
  { size: 12, strong: 0.6 },
];

/** The same colour on the graphics card. */
const colourNode = (colour: number) => vec3(...new Color(colour).toArray());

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
  material.colorNode = mix(colourNode(WHITE), colourNode(GRID), max(near ?? 0, far ?? 0));
  const floor = new Mesh(new CircleGeometry(ENDLESS, 48).rotateX(-Math.PI / 2), material);
  floor.position.y = FLOOR;
  floor.receiveShadow = true;
  return floor;
}

/** The land around it is higher, so a round pond is enough for a long lake. */
function createWater(): Mesh {
  const reach = LAKE_REACH + Math.hypot(BAY.x - LAKE.x, BAY.z - LAKE.z) / 2;
  const pond = new CircleGeometry(reach, 24).rotateX(-Math.PI / 2);
  pond.translate((LAKE.x + BAY.x) / 2, 0, (LAKE.z + BAY.z) / 2);
  const water = new Mesh(pond, new MeshStandardMaterial({ color: WATER, roughness: 0.95 }));
  water.receiveShadow = true;
  return water;
}

/** The white floor that never ends, and the pond in the land. */
export const createFloor = (): Object3D => new Group().add(createWhiteFloor(), createWater());
