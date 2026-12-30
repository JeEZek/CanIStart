import { smoothstep, texture } from 'three/tsl';
import {
  DataTexture,
  DataUtils,
  HalfFloatType,
  LinearFilter,
  type Node,
  RedFormat,
} from 'three/webgpu';
import { HALF, type Point } from '../map.ts';
import { clock, SPANS } from './clock.ts';

type IsRoad = (x: number, z: number) => boolean;

/** The land in squares of 37 centimeters. */
const SIDE = 256;
const PIECE = (HALF * 2) / SIDE;
/** The first road begins here at the front edge, and from it one gets to all others. */
const BEGINS: Point = { x: -0.6, z: HALF - 1 };
const NEVER = 1e6;
/** The farthest corner of the land is reached a little before the end of the time. */
const READY = 0.94;
/** The four squares before one, in the order of the list, and how far they are. Behind it lie the same four. */
const BEFORE = [
  { step: 1, long: PIECE },
  { step: SIDE, long: PIECE },
  { step: SIDE + 1, long: PIECE * Math.SQRT2 },
  { step: SIDE - 1, long: PIECE * Math.SQRT2 },
];

const placeOf = (i: number): Point => ({
  x: ((i % SIDE) + 0.5) * PIECE - HALF,
  z: (Math.floor(i / SIDE) + 0.5) * PIECE - HALF,
});

/** How far it is on the roads, and at last beside them, from the front edge to every square of the land. */
export function measureRoads(isRoad: IsRoad): number[] {
  const places = Array.from({ length: SIDE * SIDE }, (_, i) => placeOf(i));
  const isOpen = places.map(({ x, z }) => isRoad(x, z));
  const far = places.map(({ x, z }): number =>
    Math.hypot(x - BEGINS.x, z - BEGINS.z) < 1.4 ? 0 : NEVER,
  );
  /** One look at all squares, forwards or backwards. Is there a shorter way to one of them over the squares before it? */
  function look(sign: 1 | -1, isOnRoads: boolean): boolean {
    let isShorter = false;
    for (let k = 0; k < far.length; k++) {
      const i = sign > 0 ? k : far.length - 1 - k;
      if (isOnRoads && !isOpen[i]) continue;
      const known = far[i] ?? NEVER;
      let best = known;
      for (const { step, long } of BEFORE)
        best = Math.min(best, (far[i - step * sign] ?? NEVER) + long);
      far[i] = best;
      isShorter ||= best < known;
    }
    return isShorter;
  }
  const lookBothWays = (isOnRoads: boolean) => [look(1, isOnRoads), look(-1, isOnRoads)];
  while (lookBothWays(true).includes(true));
  // The edges of the roads are soft, so everything beside them gets a number too.
  lookBothWays(false);
  return far;
}

/** The arrow draws the roads from the front edge into the village. Returns how much of them is there at a place, from 0 to 1. */
export function createRoadTimes(isRoad: IsRoad): (place: Node<'vec2'>) => Node<'float'> {
  const far = measureRoads(isRoad);
  const longest = far.reduce((most, one) => Math.max(most, one));
  const [from, to] = SPANS.roads;
  const data = Uint16Array.from(far, (one) =>
    DataUtils.toHalfFloat(from + (to - from) * READY * (one / longest)),
  );
  const map = new DataTexture(data, SIDE, SIDE, RedFormat, HalfFloatType);
  map.magFilter = map.minFilter = LinearFilter;
  map.needsUpdate = true;
  return (place) => {
    const comes = texture(map, place.div(HALF * 2).add(0.5)).r;
    return smoothstep(comes, comes.add(0.05), clock);
  };
}
