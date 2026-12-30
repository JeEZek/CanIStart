import { Matrix4, type Mesh, type Object3D, Vector3 } from 'three/webgpu';
import { smooth } from '../../core/curves.ts';
import { handsOf, type Point } from '../../core/grab.ts';
import { type Cardboard, start } from './logic.ts';
import { AROUND_HIM } from './pieces.ts';
import { seenFromHim } from './places.ts';
import { LONG, SHOULDER } from './reach.ts';
import { createRope, type Knot } from './rope.ts';
import { createTube, RADIUS } from './tube.ts';
import { SLAM } from './wayDown.ts';

/** So many points from the shoulder to his hands, and all of them. The rest hangs out of his hands. */
const HELD = 22;
const POINTS = 31;
const GAP = LONG / HELD;
/** Over the shoulder and down the back of the board, where it is tied. On the board, in meters. */
const OVER = [
  [0.3, 1.72, -0.21],
  [0.45, 1.85, -0.215],
  [0.58, 2, -0.21],
  [0.62, 2.12, -0.15],
  [0.62, 2.135, -0.05],
] as const;
const BONES = OVER.length + POINTS;
/** Every gap is drawn in so many rows. */
const FINE = 4;
/** So high it lies on the stones. */
const LIES = 0.06;
/** Half as wide as the board, and so far behind its print the rope may still be pulled back to the front. */
const BOARD = { half: 1.25, deep: 0.6 };
/** So many points beside his hands and beside the shoulder follow them in every picture. */
const FOLLOWS = 7;
/** Before the game begins it hangs and lies still. */
const SETTLES = 120;
/**
 * So many steps before the board hits the ground the air under it begins to flee, and so long it blows. It throws the
 * rope out to that side on which most of it lies, so much faster in every step, but not from so far away.
 */
const WIND = { before: 13, steps: 12, aside: 0.014, out: 0.002, up: 0.007, reaches: 2.1 };

/** Everything here is told from the turned pedestal. */
function onStage(point: Point, to: Vector3): Vector3 {
  const { across, before } = seenFromHim(point);
  return to.set(across, point.y, before);
}

function blowAway(knots: readonly Knot[], fallen: number): void {
  const since = fallen - SLAM + WIND.before;
  if (since < 0 || since >= WIND.steps) return;
  const middle = knots.reduce((sum, { at }) => sum + at.x, 0) / knots.length;
  if (Math.abs(middle) > WIND.reaches) return;
  for (const { before } of knots) {
    before.x -= middle < 0.1 ? -WIND.aside : WIND.aside;
    before.y -= WIND.up;
    before.z -= WIND.out;
  }
}

/** It hangs down before the board and then lies on the stones in a soft bow. */
function layDown(from: Vector3, end: Vector3): Vector3[] {
  const down = Math.ceil((from.y - LIES) / GAP);
  return Array.from({ length: POINTS }, (_, i) => {
    const hangs = Math.min(i, down);
    const at = new Vector3(from.x, Math.max(LIES, from.y - hangs * GAP), from.z + 0.012 * hangs);
    if (i <= down) return at;
    const part = (i - down) / (POINTS - 1 - down);
    at.lerp(end, part).x += Math.sin(part * Math.PI * 1.5) * 0.16;
    return at;
  });
}

interface Cord {
  readonly view: Mesh;
  step(state: Cardboard): void;
  draw(share: number, state: Cardboard): void;
}

/** One long rope: tied behind the shoulders of the board, over one of them and down to the ground. */
export function createCord(card: Object3D): Cord {
  const tube = createTube((BONES - 1) * FINE + 1, GAP / FINE);
  tube.view.geometry.boundingSphere = AROUND_HIM;
  const shoulder = new Vector3();
  const findShoulder = (): Vector3 =>
    shoulder.set(SHOULDER.across, SHOULDER.up, SHOULDER.before).applyMatrix4(card.matrix);
  const end = onStage(start.haul.end, new Vector3());
  const { knots, step: stepRope } = createRope(layDown(findShoulder(), end), GAP);
  const bones = Array.from({ length: BONES }, () => new Vector3());
  const line = Array.from({ length: (BONES - 1) * FINE + 1 }, () => new Vector3());
  const hands = new Vector3();
  const help = new Vector3();
  const toCard = new Matrix4();
  /** How firmly he holds it, from 0 to 1. */
  let grasps = 0;

  /** Nobody pulls it through the board. */
  function stayBefore(): void {
    toCard.copy(card.matrix).invert();
    for (const { at, isHeld } of knots) {
      if (isHeld) continue;
      const { x, y, z } = help.copy(at).applyMatrix4(toCard);
      if (Math.abs(x) > BOARD.half || y < 0 || z > RADIUS || z < -BOARD.deep) continue;
      at.copy(help.setZ(RADIUS).applyMatrix4(card.matrix));
    }
  }

  function step({ haul, fallen }: Cardboard): void {
    const { isHeld, tug } = haul;
    blowAway(knots, fallen);
    grasps = isHeld ? grasps + (1 - grasps) * 0.28 : 0;
    onStage(handsOf(haul.now, haul.part), hands);
    onStage(haul.end, end);
    findShoulder();
    knots.forEach((knot, i) => {
      const isInHands = isHeld && (tug ? i <= HELD : i === HELD);
      const isLying = !isHeld && fallen === 0 && i === POINTS - 1;
      knot.isHeld = i === 0 || isInHands || isLying;
      if (!knot.isHeld) return;
      knot.before.copy(knot.at);
      if (i === 0) knot.at.copy(shoulder);
      else if (isLying) knot.at.lerp(end, 0.16);
      else if (tug) knot.at.lerp(help.lerpVectors(shoulder, hands, i / HELD), 0.7);
      else knot.at.lerp(hands, grasps);
    });
    stepRope();
    if (fallen < SLAM - 8) stayBefore();
  }

  /** Brings the points around this one to where it really is in this picture. */
  function follow(middle: number, to: Vector3, strong: number): void {
    const wrong = help.subVectors(to, bones[middle] ?? to).multiplyScalar(strong);
    for (let i = Math.max(OVER.length, middle - FOLLOWS); i < middle + FOLLOWS; i++)
      bones[i]?.addScaledVector(wrong, smooth(1 - Math.abs(i - middle) / FOLLOWS));
  }

  /** The rope goes from the shoulder into his hands. The nearer that is to its whole length, the straighter it is. */
  function hold(share: number, { before, now, part }: Cardboard['haul']): void {
    const mid = (from: number, to: number) => from + (to - from) * share;
    const [x, y, z] = [mid(before.x, now.x), mid(before.y, now.y), mid(before.z, now.z)];
    onStage(handsOf({ ...now, x, y, z }, part), hands);
    follow(OVER.length + HELD, hands, grasps);
    const tight = smooth((shoulder.distanceTo(hands) / LONG - 0.93) / 0.055) * smooth(grasps);
    for (let i = 0; i <= HELD; i++)
      bones[OVER.length + i]?.lerp(help.lerpVectors(shoulder, hands, i / HELD), tight);
  }

  /** A soft curve through all points. */
  function smoothOut(): void {
    line.forEach((at, row) => {
      const i = Math.min(BONES - 2, Math.floor(row / FINE));
      const t = row / FINE - i;
      const [b, c] = [bones[i] ?? at, bones[i + 1] ?? at];
      const [a, d] = [bones[i - 1] ?? b, bones[i + 2] ?? c];
      for (const axis of ['x', 'y', 'z'] as const) {
        const [p, q, r, s] = [a[axis], b[axis], c[axis], d[axis]];
        at[axis] =
          q + 0.5 * t * (r - p + t * (2 * p - 5 * q + 4 * r - s + t * (3 * (q - r) + s - p)));
      }
    });
  }

  for (let i = 0; i < SETTLES; i++) step(start);
  return {
    view: tube.view,
    step,
    draw(share, { haul }) {
      findShoulder();
      OVER.forEach(([x, y, z], i) => {
        bones[i]?.set(x, y, z).applyMatrix4(card.matrix);
      });
      knots.forEach(({ before, at }, i) => {
        bones[OVER.length + i]?.lerpVectors(before, at, share);
      });
      follow(OVER.length, shoulder, 1);
      if (haul.isHeld) hold(share, haul);
      smoothOut();
      tube.bend(line);
    },
  };
}
