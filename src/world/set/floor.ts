import { abs, float, fract, fwidth, max, min, mix, positionWorld, smoothstep } from 'three/tsl';
import {
  CircleGeometry,
  Group,
  Mesh,
  MeshStandardNodeMaterial,
  type Node,
  type Object3D,
} from 'three/webgpu';
import { type Block, buildBlocks } from '../../shared/blocks.ts';
import { GRASS, GREY, GRID, LIGHT_GREY, SAND, WATER, WHITE } from '../../shared/colours.ts';
import { dice } from '../dice.ts';
import { landAt } from '../growth.ts';
import { BAY, FLOOR, HALF, LAKE, LAKE_REACH, PLAIN, ROBOT } from '../map.ts';
import { colourNode, growing, type Wave } from '../wave.ts';
import { DARK_EARTH, EARTH } from './colours.ts';

/** Farther away the white air hides it. */
const ENDLESS = 900;
/** The thin lines from near, and the ones that are left from high above. */
const CELLS = [
  { size: 1, strong: 1 },
  { size: 12, strong: 0.6 },
];
/** The cut in front consists of pieces that are so wide, so that its layers are not straight. */
const CUT_PIECE = 2;
const HIGH = PLAIN - FLOOR;
const STONES = 70;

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
function createWater(wave: Wave): Mesh {
  const reach = LAKE_REACH + Math.hypot(BAY.x - LAKE.x, BAY.z - LAKE.z) / 2;
  const pond = new CircleGeometry(reach, 24).rotateX(-Math.PI / 2);
  pond.translate((LAKE.x + BAY.x) / 2, 0, (LAKE.z + BAY.z) / 2);
  const water = new Mesh(pond, growing(wave, colourNode(WATER), FLOOR - 0.06));
  water.receiveShadow = true;
  return water;
}

/** The front side of the land, where it is cut off: grass, brown earth and sand, with stones in it. */
function createCut(): Mesh {
  const roll = dice(17);
  const layers = Array.from({ length: (HALF * 2) / CUT_PIECE }, (_, i): Block[] => {
    const x = -HALF + (i + 0.5) * CUT_PIECE;
    const sand = 0.24 + roll() * 0.1;
    const earth = 0.52 + roll() * 0.08;
    const dark = 0.82 + roll() * 0.06;
    const layer = (from: number, to: number, colour: number): Block => ({
      size: [CUT_PIECE, to - from, 0.4],
      at: [x, from, HALF - 0.2],
      colour,
    });
    return [
      layer(0, sand, SAND),
      layer(sand, earth, EARTH),
      layer(earth, dark, DARK_EARTH),
      layer(dark, HIGH - 0.01, GRASS),
    ];
  }).flat();
  const stones = Array.from({ length: STONES }, (): Block => {
    const size = 0.08 + roll() * 0.13;
    return {
      size: [size * 1.5, size, 0.08],
      at: [(roll() - 0.5) * (HALF * 2 - 1), 0.08 + roll() * 0.6, HALF],
      colour: roll() < 0.5 ? GREY : LIGHT_GREY,
      turn: [0, 0, roll()],
    };
  });
  const cut = buildBlocks([...layers, ...stones]);
  cut.position.y = FLOOR;
  cut.castShadow = false;
  return cut;
}

interface Floor {
  readonly view: Object3D;
  /** `eye` is how far in front the camera stands. */
  grow(grown: number, eye: number): void;
}

/** The white floor that never ends, the pond in the land and the cut at its front. */
export function createFloor(wave: Wave): Floor {
  const cut = createCut();
  return {
    view: new Group().add(createWhiteFloor(), createWater(wave), cut),
    grow(grown, eye) {
      const high = landAt(grown, HALF - ROBOT.z);
      // The camera looks to the back, so it only sees the cut from outside.
      cut.visible = high > 0 && eye > HALF;
      cut.scale.y = high;
    },
  };
}
