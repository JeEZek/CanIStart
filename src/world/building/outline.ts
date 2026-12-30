import {
  float,
  fwidth,
  max,
  min,
  mix,
  positionWorld,
  smoothstep,
  step,
  vec2,
  vec3,
} from 'three/tsl';
import type { Node } from 'three/webgpu';
import { HALF } from '../map.ts';
import { clock, partNode, SPANS } from './clock.ts';

type Value = Node<'float'>;
type Colour = Node<'vec3'>;
type Place = Node<'vec2'>;

const BLUE = vec3(0.02, 0.2, 0.9);
const RED = vec3(1.6, 0.06, 0.05);
const GREEN = vec3(0.1, 0.9, 0.08);
/** Inside of the frame the floor is a little blue. */
const TINT = vec3(0.72, 0.86, 1);
/** So many pixels thick, however far away they are. */
const THICK = { axis: 1.25, frame: 1.5 };
/** The white squares at the corners and in the middle of every side, with a blue rim. */
const GRIP = { size: 1.05, rim: 0.4 };
const GRIPS = [-1, 0, 1]
  .flatMap((x) => [-1, 0, 1].map((z) => ({ x, z })))
  .filter(({ x, z }) => x !== 0 || z !== 0);

/** How far a place is from the border of a rectangle, below 0 inside. */
function fromBox(at: Place, middle: Place, half: Place): Value {
  const out = at.sub(middle).abs().sub(half);
  return max(out, 0)
    .length()
    .add(min(max(out.x, out.y), 0));
}

/** The axes of a 3D program: red goes to the right, green to the back. They stay until the colour comes. */
function drawAxes(colour: Colour): Colour {
  const { x, z } = positionWorld;
  const comes = smoothstep(0.15, 0.75, clock);
  const isThere = comes.mul(smoothstep(0, 0.25, partNode('colour')).oneMinus());
  const lineAt = (away: Value) => {
    const pixel = fwidth(away);
    const isLine = smoothstep(pixel.mul(THICK.axis), pixel.mul(THICK.axis + 1), away.abs());
    return isLine.oneMinus().mul(isThere);
  };
  return mix(mix(colour, RED, lineAt(z)), GREEN, lineAt(x));
}

/**
 * The frame of a drawing program around the land, pulled open from its far left corner towards us. It goes when the sky comes.
 * `floor` is the white floor with its lines, `paper` without them.
 */
export function drawOutline(floor: Colour, paper: Colour): Colour {
  const at = positionWorld.xz;
  const first = vec2(-HALF, -HALF);
  const last = mix(first, vec2(HALF, HALF), partNode('outline'));
  const middle = first.add(last).mul(0.5);
  const half = last.sub(first).mul(0.5);
  const pixel = fwidth(at.x).max(fwidth(at.y));
  const isThere = step(SPANS.outline[0], clock).mul(
    smoothstep(0, 1 / 3, partNode('sky')).oneMinus(),
  );
  const thick = pixel.mul(THICK.frame);
  const box = fromBox(at, middle, half);
  const isInside = smoothstep(0, pixel, box).oneMinus().mul(isThere);
  const isLine = smoothstep(thick, thick.add(pixel), box.abs()).oneMinus().mul(isThere);
  const grip = GRIPS.map(({ x, z }) =>
    fromBox(at, middle.add(half.mul(vec2(x, z))), vec2(GRIP.size, GRIP.size)),
  ).reduce((one, other) => min(one, other), float(100));
  const isGrip = smoothstep(0, pixel, grip).oneMinus().mul(isThere);
  const isRim = smoothstep(-GRIP.rim - 0.05, -GRIP.rim + 0.05, grip).mul(isGrip);
  const tinted = mix(floor, floor.mul(TINT), isInside);
  return mix(mix(mix(drawAxes(tinted), BLUE, isLine), paper, isGrip), BLUE, isRim);
}
