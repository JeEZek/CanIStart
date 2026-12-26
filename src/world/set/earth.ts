import {
  fwidth,
  mix,
  mx_noise_float,
  positionLocal,
  sin,
  smoothstep,
  transformNormalToView,
  vec2,
  vec3,
} from 'three/tsl';
import { Mesh, MeshStandardNodeMaterial, type Node, PlaneGeometry } from 'three/webgpu';
import { FLOOR, HALF, PLAIN } from '../map.ts';
import { colourNode } from '../wave.ts';

type Value = Node<'float'>;
type Place = Node<'vec2'>;

const HIGH = PLAIN - FLOOR;
/** From the white floor up: clay, brown earth, dark earth and a dark crust under the grass. */
const CLAY = 0xe2b48c;
const LAYERS = [
  { from: 0.36, wave: 0.06, colour: 0xb0704a },
  { from: 0.7, wave: 0.05, colour: 0x84523a },
  { from: 0.9, wave: 0.025, colour: 0x583a2a },
];
/** How rough the earth is: lumps per unit, and how steep they are, measured over one small `step`. */
const LUMPS = { small: 30, large: 8, step: 0.012, steep: 0.9 };

/** 1 up to this distance, then 0, with a soft edge of one pixel. */
const within = (distance: Value, reach: Value | number): Value => {
  const pixel = fwidth(positionLocal.x).max(fwidth(positionLocal.y));
  return smoothstep(pixel.negate(), pixel, distance.sub(reach)).oneMinus();
};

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
  return { colour: colour.mul(lumps.mul(0.3).add(1)), slope };
}

/**
 * The front side of the land, where it is cut off: a dark crust, dark earth, brown earth and clay.
 * All of it is painted on one flat wall by the graphics card.
 */
export function createCut(): Mesh {
  const place = positionLocal.xy;
  const look = paintLayers(place, lumpsAt(place));
  const material = new MeshStandardNodeMaterial({ roughness: 0.95 });
  material.colorNode = look.colour;
  material.normalNode = transformNormalToView(vec3(look.slope, 1).normalize());
  const cut = new Mesh(new PlaneGeometry(HALF * 2, HIGH).translate(0, HIGH / 2, HALF), material);
  cut.position.y = FLOOR;
  cut.receiveShadow = true;
  return cut;
}
