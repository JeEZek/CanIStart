import {
  abs,
  float,
  floor,
  fract,
  fwidth,
  hash,
  mix,
  mx_noise_float,
  positionLocal,
  sin,
  smoothstep,
  step,
  transformNormalToView,
  vec2,
  vec3,
} from 'three/tsl';
import { Mesh, MeshStandardNodeMaterial, type Node, PlaneGeometry } from 'three/webgpu';
import { colourNode } from '../../shared/colourNode.ts';
import { FLOOR, HALF, PLAIN } from '../map.ts';

type Value = Node<'float'>;
type Place = Node<'vec2'>;

const HIGH = PLAIN - FLOOR;
/** From the white floor up: clay, brown earth, dark earth and a dark crust under the grass. */
const CLAY = 0xf2ccae;
const LAYERS = [
  { from: 0.36, wave: 0.06, colour: 0xb97f5a },
  { from: 0.7, wave: 0.05, colour: 0x7f523c },
  { from: 0.9, wave: 0.025, colour: 0x553a2c },
];
/** The mat of the grass ends in blades of different length. */
const MAT = { colour: 0x7f8f38, from: 0.985, blade: 0.035, long: 0.075 };
/** One root may hang in every piece of this width. */
const ROOT = { every: 0.3, thick: 0.008, top: 0.97, long: 0.32, zigzag: 0.05, colour: 0xfff0d2 };
/** In every field of this size there may lie one stone. The sizes of the stones are parts of the field. */
const STONES = [
  { field: 0.8, chance: 0.6, small: 0.1, large: 0.25, seed: 0 },
  { field: 0.36, chance: 0.6, small: 0.08, large: 0.25, seed: 700 },
  { field: 0.21, chance: 0.5, small: 0.08, large: 0.23, seed: 1900 },
];
/** They lie between these heights, and they are so flat. */
const LIES = { from: 0.05, to: 0.84, flat: 0.68 };
/** They must stay pale in the orange light. */
const STONES_SHINE = 1.35;
const PALE_STONE = 0xf4f0ee;
const GREY_STONE = 0xbdb8b6;
/** How rough the earth is: lumps per unit, and how steep they are, measured over one small `step`. */
const LUMPS = { small: 30, large: 8, step: 0.012, steep: 0.55 };

/** 1 up to this distance, then 0, with a soft edge of one pixel. */
const within = (distance: Value, reach: Value | number): Value => {
  const pixel = fwidth(positionLocal.x).max(fwidth(positionLocal.y));
  return smoothstep(pixel.negate(), pixel, distance.sub(reach)).oneMinus();
};

/** A number from 0 to 1 that belongs to this field. */
const chanceOf = (field: Place, seed: number): Value =>
  hash(
    field.x
      .add(HALF * 40)
      .add(field.y.mul(3001))
      .add(seed),
  );

const lumpsAt = (place: Place): Value =>
  mx_noise_float(place.mul(LUMPS.small))
    .mul(0.5)
    .add(mx_noise_float(place.mul(LUMPS.large)).mul(0.5));

interface Look {
  readonly colour: Node<'vec3'>;
  /** How far the surface leans to the right and up. */
  readonly slope: Place;
}

function paintLayers(place: Place, lumps: Value): Look {
  const { x, y } = place;
  const next = (right: number, up: number) => lumpsAt(place.add(vec2(right, up))).sub(lumps);
  const slope = vec2(next(LUMPS.step, 0), next(0, LUMPS.step)).mul(-LUMPS.steep);
  let colour: Node<'vec3'> = colourNode(CLAY);
  LAYERS.forEach((layer, i) => {
    const edge = sin(x.mul(1.1).add(i * 2.3))
      .add(sin(x.mul(2.9).add(i)).mul(0.5))
      .add(sin(x.mul(7.7).add(i * 5)).mul(0.25))
      .mul(layer.wave)
      .add(layer.from);
    colour = mix(colour, colourNode(layer.colour), within(edge.sub(y), 0));
  });
  return { colour: colour.mul(lumps.mul(0.22).add(1)), slope };
}

/** Lays at most one stone into every field. A stone is a flat ball, and it is a little crooked. */
function addStones(
  place: Place,
  lumps: Value,
  ground: Look,
  stones: (typeof STONES)[number],
): Look {
  const { field, chance, small, large, seed } = stones;
  const cell = floor(place.div(field));
  const roll = (what: number) => chanceOf(cell, seed + what);
  const radius = mix(small, large, roll(1).pow(1.6));
  const middle = vec2(roll(2), roll(3)).mul(0.3).add(0.35);
  const high = cell.y.add(middle.y).mul(field);
  const isThere = step(roll(4), chance).mul(step(LIES.from, high)).mul(step(high, LIES.to));
  const from = fract(place.div(field))
    .sub(middle)
    .add(lumps.mul(0.03))
    .div(vec2(radius, radius.mul(LIES.flat)));
  const isStone = within(from.length().sub(1).mul(radius).mul(field), 0).mul(isThere);
  // The sun shines from the left and from above, so it is dark on the other side.
  const shade = smoothstep(0.7, 1.35, from.add(vec2(-0.25, 0.25)).length())
    .oneMinus()
    .mul(isThere);
  const stone = mix(colourNode(PALE_STONE), colourNode(GREY_STONE), roll(5));
  return {
    colour: mix(ground.colour.mul(shade.mul(-0.6).add(1)), stone.mul(STONES_SHINE), isStone),
    slope: mix(ground.slope, from.mul(0.9), isStone),
  };
}

/** Thin pale roots that hang down from the grass in a zigzag. */
function rootsAt({ x, y }: Place): Value {
  const piece = vec2(floor(x.div(ROOT.every)), 0);
  const roll = (what: number) => chanceOf(piece, 5000 + what);
  const down = float(ROOT.top).sub(y);
  const zigzag = abs(fract(down.mul(roll(1).mul(3).add(3)).add(roll(2))).sub(0.5)).mul(
    ROOT.zigzag * 2,
  );
  const middle = roll(3).mul(0.5).add(0.2).mul(ROOT.every).add(zigzag);
  const aside = abs(fract(x.div(ROOT.every)).mul(ROOT.every).sub(middle));
  const long = roll(4).mul(ROOT.long);
  return within(aside, ROOT.thick).mul(within(down, long)).mul(step(0, down));
}

/** The lower end of the grass, blade by blade. */
function matAt({ x, y }: Place): Value {
  const blade = x.div(MAT.blade);
  const long = chanceOf(vec2(floor(blade), 0), 9000).mul(MAT.long);
  const tip = abs(fract(blade).sub(0.5)).mul(-2).add(1).mul(long);
  return within(float(MAT.from).sub(tip).sub(y), 0);
}

/**
 * The front side of the land, where it is cut off: grass, roots, dark earth, brown earth and clay
 * with stones in it. All of it is painted on one flat wall by the graphics card.
 */
export function createCut(): Mesh {
  const place = positionLocal.xy;
  const lumps = lumpsAt(place);
  let look = paintLayers(place, lumps);
  for (const stones of STONES) look = addStones(place, lumps, look, stones);
  const material = new MeshStandardNodeMaterial({ roughness: 0.95 });
  const rooted = mix(look.colour, colourNode(ROOT.colour), rootsAt(place));
  material.colorNode = mix(rooted, colourNode(MAT.colour), matAt(place));
  material.normalNode = transformNormalToView(vec3(look.slope, 1).normalize());
  const cut = new Mesh(new PlaneGeometry(HALF * 2, HIGH).translate(0, HIGH / 2, HALF), material);
  cut.position.y = FLOOR;
  cut.receiveShadow = true;
  return cut;
}
