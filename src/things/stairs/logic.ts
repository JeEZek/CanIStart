import { arc, smooth } from '../../core/curves.ts';
import { STEP_SECONDS } from '../../core/steps.ts';
import type { Walker } from '../../core/walk.ts';
import { clamp, type Direction, overHim, touch, wedgedAt } from './touch.ts';
import { HOUSE, wayToDoor } from './track.ts';

interface Hop {
  readonly from: number;
  readonly to: number;
  readonly high: number;
  readonly steps: number;
  /** The hop into the place at the door. After it nothing moves any more. */
  readonly isLast: boolean;
}

export interface Stairs {
  /** How far they have rolled along the walls. 0 is the middle of the blank wall. */
  readonly way: number;
  /** The part of it that they rolled in the last step. */
  readonly moved: number;
  /** Metres a second. */
  readonly speed: number;
  /** Steps since somebody pushed them. */
  readonly calm: number;
  /** Where they roll to when nobody holds them. It comes nearer to the door with every new push. */
  readonly rest: number;
  /** Steps since he runs against them and the wall and nothing gives way. */
  readonly wedged: number;
  /** How far the visitor had run at the last step. */
  readonly ran: number;
  /** The visitor is in the air. */
  readonly isInAir: boolean;
  /** How far they lean, in radians. They swing like on a spring. */
  readonly lean: number;
  readonly swing: number;
  readonly hop: Hop | null;
}

const FASTEST_ROLL = 5.5;
const ROLLS_ON = 0.95;
/** So near to the door, on the right wall already, they jump into place by themselves. */
const CATCHES = 1.3;
const HOP_STEPS = 22;
const INTO_PLACE = 0.55;
/** Over the head of the visitor. */
const OVER_HIM = 1.5;
/** Whoever pushed them towards the door and slid off has not lost it: they roll on for about a metre. */
const SLID_OFF = 3.4;
/** Whoever is wedged between them and the wall feels them shake, then they make way. */
const MAKES_WAY = { after: 14, speed: 3.4 };
/** Pushed the wrong way and then left alone, they come back, but not from behind the house. */
const COMES_BACK = { after: 40, slowest: 1.2, fastest: 4, grip: 0.06, from: -5.5, nearer: 0.7 };
/** Whoever lands near them shakes the ground, and they roll a little towards the door. */
const SHAKE = { near: 5, speed: 1.2 };
const LANDS = 0.2;
/** Metres in one step. Less than this nobody sees. */
const STANDS = 0.004;
const SPRING = { pull: 0.12, rest: 0.86, lean: 0.03 };

export const start: Stairs = {
  way: 0,
  moved: 0,
  speed: 0,
  calm: 0,
  rest: 0,
  wedged: 0,
  ran: 0,
  isInAir: false,
  lean: 0,
  swing: 0,
  hop: null,
};

export const isRepaired = ({ hop }: Stairs): boolean =>
  hop?.isLast === true && hop.steps >= HOP_STEPS;

function sway({ lean, swing }: Stairs, speed: number) {
  const next = (swing + (-speed * SPRING.lean - lean) * SPRING.pull) * SPRING.rest;
  return { lean: lean + next, swing: next };
}

/** How high they are in a hop, `later` steps after the last step. */
export function heightOf({ hop }: Stairs, later = 0): number {
  if (!hop) return 0;
  return hop.high * arc(Math.min(1, (hop.steps + later) / HOP_STEPS));
}

function hopOn(stairs: Stairs, hop: Hop): Stairs {
  const steps = hop.steps + 1;
  const way = hop.from + (hop.to - hop.from) * smooth(steps / HOP_STEPS);
  const isOver = steps >= HOP_STEPS && !hop.isLast;
  return {
    ...stairs,
    way,
    moved: way - stairs.way,
    speed: 0,
    ...sway(stairs, 0),
    hop: isOver ? null : { ...hop, steps },
  };
}

/** The hop that begins now, if there is one. A hop that comes near to the door ends in its place. */
function nextHop(way: number, over: number): Hop | null {
  const left = wayToDoor(way);
  const hop = { from: way, steps: 0 };
  if (Math.abs(left) < CATCHES) return { ...hop, to: way + left, high: INTO_PLACE, isLast: true };
  if (over === 0) return null;
  const isLast = over * left > 0 && Math.abs(over) > Math.abs(left) - CATCHES;
  return { ...hop, to: way + (isLast ? left : over), high: OVER_HIM, isLast };
}

/** Kirill does it himself: from wherever they are they hop to the door at once. */
export function finish(stairs: Stairs): Stairs {
  const { way, hop } = stairs;
  if (hop?.isLast) return stairs;
  const to = way + wayToDoor(way);
  return { ...stairs, hop: { from: way, to, high: OVER_HIM, steps: 0, isLast: true } };
}

/** How fast they roll while nobody pushes them. */
function rollAlone({ way, speed, calm, rest }: Stairs): number {
  const { after, slowest, fastest, grip, from } = COMES_BACK;
  if (calm <= after || way >= rest || way <= from) return speed * ROLLS_ON;
  const back = Math.min(fastest, Math.max(slowest, rest - way));
  return speed + (back - speed) * grip;
}

/** What a jump of the visitor adds to their speed. */
function shake(way: number, { x, z }: Walker): number {
  const isNear = Math.hypot(x - HOUSE.x, z - HOUSE.z) < SHAKE.near;
  return isNear ? Math.sign(wayToDoor(way)) * SHAKE.speed : 0;
}

/** How fast they roll on in the moment when he slides off. A push away from the door gets no help. */
function slideOff({ way, speed, calm }: Stairs): number {
  const door = Math.sign(wayToDoor(way));
  const isPushed = calm === 0 && speed * door > 0;
  return isPushed ? door * Math.max(SLID_OFF, Math.abs(speed)) : speed;
}

/** Nobody stays wedged: from behind he rolls them to the door, from the front they hop over him. */
function makeWay(way: number, visitor: Walker, side: Direction) {
  const door = wayToDoor(way) > 0 ? 1 : -1;
  return side === door
    ? { speed: 0, over: overHim(way, visitor, door) }
    : { speed: door * MAKES_WAY.speed, over: 0 };
}

/** One step: the stairs roll on, his body pushes them, and near the door they click into place. */
export function step(stairs: Stairs, visitor: Walker): Stairs {
  const ran = visitor.way;
  if (stairs.hop) return { ...hopOn(stairs, stairs.hop), ran };
  const rolled = stairs.way + stairs.speed * STEP_SECONDS;
  const { push, over } = touch(rolled, visitor);
  const isAlone = push === 0;
  const isBack = stairs.calm > COMES_BACK.after;
  const way = rolled + push;
  const moved = way - stairs.way;
  const isInAir = visitor.y > LANDS;
  const hasLanded = stairs.isInAir && !isInAir;
  const side = Math.abs(moved) < STANDS ? wedgedAt(way, visitor, ran - stairs.ran) : 0;
  const wedged = side === 0 ? 0 : stairs.wedged + 1;
  const help = side !== 0 && wedged > MAKES_WAY.after ? makeWay(way, visitor, side) : null;
  const alone = rollAlone({ ...stairs, speed: slideOff(stairs) });
  const speed = isAlone
    ? alone + (hasLanded ? shake(way, visitor) : 0)
    : clamp(moved / STEP_SECONDS, FASTEST_ROLL);
  // On the way back they do not let him push them away again, they hop over him.
  const back = isBack && stairs.speed > 0 && push < 0 ? over : 0;
  return {
    way,
    moved,
    speed: help?.speed || speed,
    calm: isAlone ? stairs.calm + 1 : 0,
    rest: stairs.rest + (isBack && !isAlone ? COMES_BACK.nearer : 0),
    wedged,
    ran,
    isInAir,
    ...sway(stairs, speed),
    hop: nextHop(way, help?.over || back),
  };
}
