import { exp, float, renderGroup, uniform, vec2, vec3 } from 'three/tsl';
import type { Node } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import type { Point } from '../map.ts';
import { PULLS } from './arrow.ts';
import { clock } from './clock.ts';

type Place = Node<'vec2'>;

/** While the arrow holds the ground it hangs like a tent: so high it is, and so quickly it gets lower beside the arrow. */
const TENT = { high: PULLS.high * 0.8, wide: 18.57 };
/** Then a wave runs to all sides: so many meters per second, and it lives for so many seconds. */
const WAVE = { high: 3.6, wide: 5.5, quick: 130, calms: 1.6, seconds: 2 };

/** How high the tent is. When the arrow lets go it swings until it lies still. */
function tentAt(now: number): number {
  const since = now - PULLS.lets;
  if (since >= 0) return TENT.high * Math.exp(-since * 6) * Math.cos(since * 17);
  return TENT.high * smooth((now - PULLS.from) / (PULLS.lets - PULLS.from - 0.06));
}

function waveAt(now: number): number {
  const since = now - PULLS.lets;
  return since >= 0 && since < WAVE.seconds ? WAVE.high * Math.exp(-since * WAVE.calms) : 0;
}

/** So far the wave has come. */
const frontAt = (now: number): number => (now - PULLS.lets) * WAVE.quick;

/** So much higher the ground is at this place. */
export function pulledAt({ x, z }: Point, now = clock.value): number {
  const away = Math.hypot(x - PULLS.x, z - PULLS.z);
  const wave = Math.exp(-(((away - frontAt(now)) / WAVE.wide) ** 2)) * waveAt(now);
  return wave + Math.exp(-away / TENT.wide) * tentAt(now);
}

const changing = (valueAt: (now: number) => number) =>
  uniform(0)
    .setGroup(renderGroup)
    .onRenderUpdate(() => valueAt(clock.value));
const tent = changing(tentAt);
const wave = changing(waveAt);
const front = changing(frontAt);

/** The same on the graphics card. */
export function pulledNode(place: Place): Node<'float'> {
  const away = place.sub(vec2(PULLS.x, PULLS.z)).length();
  const runs = exp(away.sub(front).div(WAVE.wide).pow(2).negate()).mul(wave);
  return runs.add(exp(away.div(-TENT.wide)).mul(tent));
}

/** Where the pulled ground looks. `normal` is its direction when it lies still. */
export function leanOver(normal: Node<'vec3'>, place: Place): Node<'vec3'> {
  const step = float(0.6);
  const here = pulledNode(place);
  const rises = (way: Place) =>
    pulledNode(place.add(way.mul(step)))
      .sub(here)
      .div(step);
  return normal
    .div(normal.y)
    .sub(vec3(rises(vec2(1, 0)), 0, rises(vec2(0, 1))))
    .normalize();
}
