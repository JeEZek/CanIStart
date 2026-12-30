import type { Act } from './act.ts';
import { smooth } from './curves.ts';
import type { Point } from './grab.ts';
import type { Wish } from './input.ts';
import { findFloor, lookAround, pushOut, type Spot } from './solid.ts';
import { STEP_SECONDS } from './steps.ts';
import { highestOf, type Land, RUN_SPEED, turnTowards, type Walker, walk } from './walk.ts';

/** He holds an edge with both hands and pulls himself up over it. */
export interface Climb {
  /** How much of it is done, from 0 to 1. */
  readonly part: number;
  /** The place between his hands. */
  readonly edge: Point;
  /** Here he stands in the end. */
  readonly goal: Point;
  /** Here he was when he caught it, and this part of it he could leave out because he was already high. */
  readonly from: Point & { readonly part: number };
}

const LASTS_SECONDS = 0.95;
/** He dangles, pulls himself up and lies on the edge until these parts of it. Then he puts up a knee and stands up. */
export const UNTIL = { dangles: 0.28, pulls: 0.5, lies: 0.57 };
/** After such a part of it he hangs straight below the edge. */
const SETTLES = 0.1;
/** Where his feet are when he hangs with long arms, and when he lies on the edge with his belly. */
const HANGS = { below: 0.86, before: 0.16 };
const LIES = { below: 0.27, before: 0.03 };

/** What his feet nearly reach needs no hands, and nothing that ends so low above the ground. */
const NEARLY = 0.2;
const LOW = 0.6;
/** An edge may be so far before him. His hands lie a little behind it. */
const REACH = { far: 0.35, step: 0.02, behind: 0.08 };
/** Whoever falls stretches his arms out for it: so much farther, and so much higher. */
const FALLS = { far: 0.35, high: 0.13 };
/** He also reaches for an edge beside his way, first a little to each side. */
const ASIDE = [0, 0.45, -0.45, 0.9, -0.9];
/** So far from the edge he stands up again, less if there is no room. Up to there nothing may be in his way. */
const ROLLS = [0.55, 0.45, 0.35, 0.25];
/** The floor above may go up like a roof, but not down like behind a rail. */
const SLOPE = { up: 1.1, down: 0.1 };
/** To know how an edge runs he looks at so many places around it. */
const LOOKS = { count: 16, away: 0.12 };
/** An edge, the place behind it where he stands up and whatever is beside that place are nearer than this. */
const NEAR = 1.7;
/** He has to want to go about there, or he lets go. A wish that is shorter than this is none. */
const WANTS = 0.3;
/** He gets up running. */
const RUNS_ON = RUN_SPEED / 2;

const along = (from: Spot, way: Spot, far: number): Spot => ({
  x: from.x + way.x * far,
  z: from.z + way.z * far,
});

/** Where he wants to go. A finger also wishes for less than keys do, so only the direction counts. */
function wayOf({ right, ahead }: Wish): Spot | null {
  const long = Math.hypot(right, ahead);
  return long < WANTS ? null : { x: right / long, z: -ahead / long };
}

/** Does this way lead about there? */
const isAbout = (way: Spot | null, inside: Spot): boolean =>
  way !== null && way.x * inside.x + way.z * inside.z >= WANTS;

function wayBetween(from: Spot, to: Spot): Spot & { readonly far: number } {
  const far = Math.hypot(to.x - from.x, to.z - from.z);
  return { x: (to.x - from.x) / far, z: (to.z - from.z) / far, far };
}

/** Straight away from an edge to where it is high. */
function findInside(land: Land, edge: Point): Spot | null {
  let x = 0;
  let z = 0;
  for (let i = 0; i < LOOKS.count; i++) {
    const angle = (i / LOOKS.count) * Math.PI * 2;
    const way = { x: Math.sin(angle), z: Math.cos(angle) };
    if (findFloor(land, along(edge, way, LOOKS.away), edge.y).y < edge.y - SLOPE.down) continue;
    x += way.x;
    z += way.z;
  }
  // On a rail it goes down on both sides, so the ways to where it is high nearly cancel each other out.
  const long = Math.hypot(x, z);
  return long < 1 ? null : { x: x / long, z: z / long };
}

/** Where he can stand so far behind the edge. */
function findPlace(land: Land, edge: Point, inside: Spot, far: number): Point | null {
  const at = along(edge, inside, far);
  const highest = edge.y + far * SLOPE.up;
  const { y, slippery } = findFloor(land, at, highest);
  if (slippery || y < edge.y - SLOPE.down || y > highest) return null;
  const free = pushOut(at, y, land.obstacles);
  return free.x === at.x && free.z === at.z ? { ...at, y } : null;
}

/** The farthest place behind the edge to which he can roll. */
function findRoom(land: Land, edge: Point, inside: Spot): Point | null {
  const places = ROLLS.map((far) => findPlace(land, edge, inside, far));
  return places.find((_, i) => places.slice(i).every((place) => place !== null)) ?? null;
}

/** Does he jump against an edge that only his hands reach, and is there room for him above it? */
function catchEdge(him: Walker, wish: Wish, world: Land): Climb | null {
  const way = wayOf(wish);
  if (him.rise === 0 || !way) return null;
  const land = lookAround(world, him, NEAR);
  const ways = him.rise < 0 ? ASIDE.map((turn) => turned(way, turn)) : [way];
  for (const one of ways) {
    const climb = catchThere(him, one, way, land);
    if (climb) return climb;
  }
  return null;
}

const turned = ({ x, z }: Spot, turn: number): Spot => ({
  x: x * Math.cos(turn) + z * Math.sin(turn),
  z: z * Math.cos(turn) - x * Math.sin(turn),
});

function catchThere(him: Walker, way: Spot, wants: Spot, land: Land): Climb | null {
  const isFalling = him.rise < 0;
  const hands = him.y + HANGS.below + (isFalling ? FALLS.high : 0);
  const reach = REACH.far + (isFalling ? FALLS.far : 0);
  let far = 0;
  let { y } = him;
  while (y < him.y + NEARLY) {
    far += REACH.step;
    if (far > reach) return null;
    ({ y } = findFloor(land, along(him, way, far), hands));
  }
  const isForFeet = y < highestOf(him) + NEARLY || y < findFloor(land, him, him.y).y + LOW;
  if (y > hands || isForFeet) return null;
  const border = { ...along(him, way, far), y };
  const inside = findInside(land, border);
  // He must also want to go up there, or he would let go of it at once.
  if (!inside || !isAbout(wants, inside)) return null;
  // On a roof his hands lie a little higher than its lowest board.
  const grips = along(border, inside, REACH.behind);
  const edge = { ...grips, y: findFloor(land, grips, y).y };
  const goal = findRoom(land, edge, inside);
  if (!goal) return null;
  // The higher he already is, the less he dangles.
  const higher = Math.max(0, him.y + HANGS.below - y);
  const part = UNTIL.dangles * Math.min(1, higher / (HANGS.below - LIES.below));
  return { part, edge, goal, from: { x: him.x, y: him.y, z: him.z, part } };
}

function placeOf({ part, edge, goal, from }: Climb): Point {
  const { far, ...inside } = wayBetween(edge, goal);
  const pulled = smooth((part - UNTIL.dangles) / (UNTIL.pulls - UNTIL.dangles));
  const rolled = Math.max(0, (part - UNTIL.lies) / (1 - UNTIL.lies));
  const before = HANGS.before + (LIES.before - HANGS.before) * pulled;
  const below = HANGS.below + (LIES.below - HANGS.below) * pulled;
  const at = along(edge, inside, (far + before) * rolled - before);
  const settled = smooth((part - from.part) / SETTLES);
  const hangs = edge.y - below;
  // If he has only just reached it, he is lifted to it while his arms get straight.
  const y = from.y < hangs ? from.y + (hangs - from.y) * settled : from.y;
  return {
    x: from.x + (at.x - from.x) * settled,
    y: y + (goal.y - y) * rolled,
    z: from.z + (at.z - from.z) * settled,
  };
}

function hang(him: Walker, climb: Climb): Walker {
  const { x, z } = wayBetween(climb.edge, climb.goal);
  const turn = turnTowards(him.turn, Math.atan2(x, z));
  if (climb.part < 1)
    return { ...him, ...placeOf(climb), turn, speedX: 0, speedZ: 0, rise: 0, climb };
  return { ...him, ...climb.goal, turn, speedX: x * RUNS_ON, speedZ: z * RUNS_ON };
}

/** What he does with his body when he does not simply run. */
export function deedOf(him: Walker): Act | null {
  if (him.climb) return { deed: 'climbs', walker: him, part: him.climb.part };
  return him.slides ? { deed: 'slides', walker: him, part: 1 } : null;
}

/**
 * One step of him: he runs and jumps, and what is too high for his feet he climbs with his hands. `slides` only says what
 * he did in the last step, so it does not go along.
 */
export function move({ climb, slides, ...him }: Walker, wish: Wish, land: Land): Walker {
  if (!climb) {
    const caught = catchEdge(him, wish, land);
    return caught ? hang(him, caught) : walk(him, wish, land);
  }
  const { x, y, z } = placeOf(climb);
  const inside = wayBetween(climb.edge, climb.goal);
  // Somebody else has taken him away from there, or he does not want to get up any more.
  const isTaken = him.x !== x || him.y !== y || him.z !== z;
  const letsGo = climb.part < UNTIL.lies && !isAbout(wayOf(wish), inside);
  if (isTaken || letsGo) return walk(him, wish, land);
  return hang(him, { ...climb, part: climb.part + STEP_SECONDS / LASTS_SECONDS });
}
