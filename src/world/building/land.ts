import { abs, cos, exp, max, mix, smoothstep, step, vec2, vec3 } from 'three/tsl';
import type { Node } from 'three/webgpu';
import { BAY, FLOOR, HALF, LAKE, LAKE_REACH, PLAIN } from '../map.ts';
import { clock, SPANS } from './clock.ts';
import { leanOver, pulledNode } from './pull.ts';

type Place = Node<'vec2'>;
type Value = Node<'float'>;
type Way = Node<'vec3'>;

/** The ground spreads from the middle to its edges in this part of its time. */
const SPREADS = 0.55;
/** First it lies flat. After a while its hills rise, and so long that needs. */
const RISES = { waits: 0.3, long: 0.6 };
/** As a sheet it lies so high above the white floor, and never lower than that. */
const SHEET = { lies: FLOOR + 0.12, lowest: FLOOR + 0.04 };
/** The edge of the land is cut straight, so it stays where it is when somebody pulls at the ground. */
const EDGE = 9;
const UP = vec3(0, 1, 0);

/** When the ground comes to a place. */
function comesAt(place: Place): Value {
  const [from, to] = SPANS.ground;
  const part = max(abs(place.x), abs(place.y)).div(HALF);
  return part.mul((to - from) * SPREADS).add(from);
}

/** From 0, there is only the white floor, to 1. */
export function isLand(place: Place): Value {
  const comes = comesAt(place);
  return smoothstep(comes, comes.add(0.03), clock);
}

/** From 0, the ground is still flat here and nothing grows on it, to 1. */
export function isRisen(place: Place): Value {
  const rises = comesAt(place).add(RISES.waits);
  return smoothstep(rises, rises.add(RISES.long), clock);
}

/** How far a place is from the middle line of the lake. */
export function fromLake(place: Place): Value {
  const along = vec2(BAY.x - LAKE.x, BAY.z - LAKE.z);
  const from = place.sub(vec2(LAKE.x, LAKE.z));
  const part = from.dot(along).div(along.dot(along)).clamp(0, 1);
  return from.sub(along.mul(part)).length();
}

/** The arrow presses the lake into the ground, first a little too deep. 1 is its real depth. */
function isPressed(): Value {
  const since = clock.sub(SPANS.lake[0]).max(0);
  return exp(since.mul(-8))
    .mul(cos(since.mul(20)))
    .oneMinus();
}

/** How high the ground is while it is built and where it looks. In the end its height is `high` and it looks to `normal`. */
export function raise(place: Place, high: Value, normal: Way): { high: Value; normal: Way } {
  const isLake = smoothstep(LAKE_REACH - 1.5, LAKE_REACH, fromLake(place)).oneMinus();
  const isFlat = isLake.mul(isPressed().oneMinus());
  const risen = isRisen(place);
  const fromEdge = max(abs(place.x), abs(place.y)).sub(HALF).negate();
  const pulled = pulledNode(place).mul(fromEdge.div(EDGE).clamp(0, 1));
  const lies = mix(SHEET.lies, mix(high, PLAIN, isFlat).max(SHEET.lowest), risen);
  const looks = mix(UP, mix(normal, UP, isFlat.clamp(0, 1)), risen).normalize();
  return { high: lies.add(pulled).max(SHEET.lowest), normal: leanOver(looks, place) };
}

/** 1 where there is water now, and how much foam lies on it: it runs from the middle of the lake to its shore. */
export function fillLake(place: Place, ripple: Value): { isWet: Value; foam: Value } {
  const [comes, ends] = SPANS.lake;
  const from = comes + 0.22;
  const full = clock
    .sub(from)
    .div(ends - from)
    .clamp(0, 1);
  const away = fromLake(place);
  const reach = full.mul(LAKE_REACH + 1.5).add(ripple);
  const isRunning = full.lessThan(1).select(1, 0);
  return {
    isWet: step(away, reach).mul(step(0.001, full)),
    foam: smoothstep(reach.sub(1.1), reach, away).mul(isRunning),
  };
}
