import {
  abs,
  atan,
  float,
  floor,
  fract,
  fwidth,
  hash,
  length,
  max,
  min,
  mix,
  round,
  smoothstep,
  vec2,
  vec3,
} from 'three/tsl';
import type { Node } from 'three/webgpu';
import { colourNode } from '../../shared/colourNode.ts';
import { SQUARE } from '../map.ts';

type Value = Node<'float'>;
type Place = Node<'vec2'>;

/** The stones lie in rings around the middle of the square. So deep is a ring, and so long is about one stone in it. */
const RING = 0.34;
const STONE = 0.4;
/** The gap at every side of a stone, and how much wider it is at some of them. */
const GAP = { least: 0.018, more: 0.022 };
const ROUND = 0.07;
/** Every stone is a low dome. So much its edges lean. */
const STEEP = 0.62;
const COLOURS = [0xb3a48e, 0x8f867c, 0xc8b08c];
/** No stone is as bright as the next one. */
const UNEVEN = 0.34;
/** Between the stones lies earth, and in the gap there is no light. */
const DARK = { gap: 0.5, deep: 0.05 };
/** From here on a ring is hardly wider than a pixel, and one sees only the colour of all stones together. */
const FADES = { from: 0.3, to: 0.8 };

interface Paving {
  /** 1 on a stone, 0 on the earth between them. */
  readonly isStone: Value;
  readonly colour: Node<'vec3'>;
  /** How much of the light comes down between the stones. */
  readonly light: Value;
  /** How far the surface leans to the right and to the front. */
  readonly slope: Place;
}

/**
 * Cobblestones as rings around the middle of the square. `share` says which part of them is still there.
 * They are only painted, but their light is the one of real domes.
 */
export function layStones(place: Place, share: Value): Paving {
  const from = place.sub(vec2(SQUARE.x, SQUARE.z));
  const far = length(from);
  const rings = far.div(RING);
  const ring = floor(rings);
  const many = max(6, round(ring.add(0.5).mul((RING * Math.PI * 2) / STONE)));
  const around = atan(from.y, from.x)
    .div(Math.PI * 2)
    .add(1);
  const stones = around.add(hash(ring.add(17))).mul(many);
  /** A number from 0 to 1 that belongs to this stone. */
  const stone = floor(stones).mod(many).add(ring.mul(211));
  const roll = (what: number) => hash(stone.add(what * 7919));

  const long = far.mul(Math.PI * 2).div(many);
  const half = vec2(long, RING).mul(0.5).sub(roll(1).mul(GAP.more).add(GAP.least));
  const at = vec2(fract(stones).sub(0.5).mul(long), fract(rings).sub(0.5).mul(RING));
  const corner = abs(at).sub(half).add(ROUND);
  // Below 0 inside of the stone.
  const edge = length(max(corner, 0))
    .add(min(max(corner.x, corner.y), 0))
    .sub(ROUND);

  const pixel = fwidth(rings);
  const isFar = smoothstep(FADES.from, FADES.to, pixel);
  const soft = pixel.mul(RING * 0.6).max(0.004);
  const isLeft = smoothstep(roll(2), roll(2).add(0.04), share);
  const isStone = mix(smoothstep(soft.negate(), soft, edge).oneMinus().mul(isLeft), share, isFar);

  const lean = at.div(half).clamp(-1, 1);
  const steep = lean.mul(lean).mul(lean).mul(STEEP).mul(isStone).mul(isFar.oneMinus());
  const out = from.div(far.max(0.01));
  const along = vec2(out.y.negate(), out.x);
  const [first = 0, second = 0, third = 0] = COLOURS;
  const kind = roll(3);
  const own = mix(
    mix(colourNode(first), colourNode(second), smoothstep(0.35, 0.5, kind)),
    colourNode(third),
    smoothstep(0.75, 0.8, kind),
  ).mul(
    roll(4)
      .mul(UNEVEN)
      .add(1 - UNEVEN / 2),
  );
  const deep = smoothstep(0, DARK.deep, edge).mul(isLeft).mul(isFar.oneMinus());
  return {
    isStone,
    colour: mix(own, colourNode(first).mul(0.94), isFar) as Node<'vec3'>,
    light: mix(float(1), float(DARK.gap), deep),
    slope: along.mul(steep.x).add(out.mul(steep.y)),
  };
}

/** Which way the ground looks where it leans so much. */
export const leaning = (normal: Node<'vec3'>, slope: Place): Node<'vec3'> =>
  normal.add(vec3(slope.x, 0, slope.y)).normalize();
