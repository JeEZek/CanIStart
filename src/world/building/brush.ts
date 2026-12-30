import { fwidth, mix, positionWorld, renderGroup, smoothstep, uniform, vec3 } from 'three/tsl';
import { type Node, Vector2 } from 'three/webgpu';
import { arrowAt } from './arrow.ts';
import { clock, SPANS } from './clock.ts';

const REACH = 9;
const BLUE = vec3(0.05, 0.35, 1);
const INSIDE = 0.35;

const middle = uniform(new Vector2())
  .setGroup(renderGroup)
  .onRenderUpdate((_, { value }) => {
    const { x, z } = arrowAt();
    value.set(x, z);
  });

/** The arrow plants the trees with a brush: a blue circle around it on the ground. */
export function brushOn(colour: Node<'vec3'>): Node<'vec3'> {
  const [from, to] = SPANS.trees;
  const isPlanting = clock.greaterThan(from).and(clock.lessThan(to)).select(1, 0);
  const away = positionWorld.xz.distance(middle).sub(REACH);
  const pixel = fwidth(away);
  const thick = pixel.max(0.3);
  const rim = smoothstep(thick, thick.add(pixel), away.abs()).oneMinus();
  const inside = smoothstep(0, pixel, away).oneMinus().mul(INSIDE);
  return mix(colour, BLUE, rim.max(inside).mul(isPlanting));
}
