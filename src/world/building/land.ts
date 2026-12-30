import { abs, max, mix, smoothstep, vec3 } from 'three/tsl';
import type { Node } from 'three/webgpu';
import { FLOOR, HALF } from '../map.ts';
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

/** How high the ground is while it is built and where it looks. In the end its height is `high` and it looks to `normal`. */
export function raise(place: Place, high: Value, normal: Way): { high: Value; normal: Way } {
  const risen = isRisen(place);
  const fromEdge = max(abs(place.x), abs(place.y)).sub(HALF).negate();
  const pulled = pulledNode(place).mul(fromEdge.div(EDGE).clamp(0, 1));
  const lies = mix(SHEET.lies, high.max(SHEET.lowest), risen);
  const looks = mix(UP, normal, risen).normalize();
  return { high: lies.add(pulled).max(SHEET.lowest), normal: leanOver(looks, place) };
}
